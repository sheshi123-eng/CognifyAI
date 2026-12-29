
from database.db import get_connection
from ai_engine.classifier import classify_ticket

from automation.workflow import (
    assign_support_team,
    determine_ticket_action,
    generate_ticket_summary,
    generate_agent_recommendation
)


def record_workflow_event(
    cursor,
    ticket_id,
    event_type,
    description,
    actor="System",
    old_value=None,
    new_value=None
):
    cursor.execute("""
        INSERT INTO workflow_events (
            ticket_id,
            event_type,
            event_description,
            actor,
            old_value,
            new_value
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        ticket_id,
        event_type,
        description,
        actor,
        old_value,
        new_value
    ))


def create_ticket(customer_name, email, subject, description):

    classification = classify_ticket(subject, description)

    category = classification["category"]
    priority = classification["priority"]
    sentiment = classification.get("sentiment", "Neutral")
    urgency = classification.get("urgency", "Low")
    confidence = classification.get("confidence", 0)

    assigned_team = assign_support_team(category)
    ticket_action = determine_ticket_action(priority)

    escalation_status = (
        "Escalated"
        if priority == "High" or urgency == "High"
        else "Normal"
    )

    ticket_data = {
        "customer_name": customer_name,
        "subject": subject,
        "description": description,
        "category": category,
        "priority": priority,
        "assigned_team": assigned_team
    }

    # Generate Gemini ticket summary with local fallback.
    try:
        from ai_engine.gemini_service import (
            generate_ticket_summary as generate_gemini_ticket_summary
        )

        ai_summary = generate_gemini_ticket_summary(subject, description)

        if ai_summary.get("success") and ai_summary.get("response"):
            summary = ai_summary["response"]
        else:
            summary = generate_ticket_summary(ticket_data)

    except Exception as error:
        print("Gemini summary fallback:", error)
        summary = generate_ticket_summary(ticket_data)

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO tickets (
                customer_name,
                email,
                subject,
                description,
                category,
                priority,
                assigned_team,
                escalation_status,
                ai_summary,
                sentiment,
                urgency,
                confidence
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            customer_name,
            email,
            subject,
            description,
            category,
            priority,
            assigned_team,
            escalation_status,
            summary,
            sentiment,
            urgency,
            confidence
        ))

        ticket_id = cursor.lastrowid

        record_workflow_event(
            cursor,
            ticket_id,
            "TICKET_CREATED",
            "New support ticket created."
        )

        record_workflow_event(
            cursor,
            ticket_id,
            "TICKET_CLASSIFIED",
            f"Ticket classified as {category}, {priority} priority."
        )

        record_workflow_event(
            cursor,
            ticket_id,
            "TEAM_ASSIGNED",
            f"Ticket assigned to {assigned_team}."
        )

        if escalation_status == "Escalated":
            record_workflow_event(
                cursor,
                ticket_id,
                "TICKET_ESCALATED",
                ticket_action["message"],
                old_value="Normal",
                new_value="Escalated"
            )

        connection.commit()

        return ticket_id

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_all_tickets(status=None, priority=None, category=None):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        query = "SELECT * FROM tickets WHERE 1=1"
        parameters = []

        if status:
            query += " AND status = ?"
            parameters.append(status)

        if priority:
            query += " AND priority = ?"
            parameters.append(priority)

        if category:
            query += " AND category = ?"
            parameters.append(category)

        query += " ORDER BY created_at DESC"

        cursor.execute(query, parameters)

        return [dict(row) for row in cursor.fetchall()]

    finally:
        connection.close()


def get_ticket_by_id(ticket_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            "SELECT * FROM tickets WHERE id = ?",
            (ticket_id,)
        )

        ticket = cursor.fetchone()

        return dict(ticket) if ticket else None

    finally:
        connection.close()


def get_ticket_workflow_history(ticket_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT *
            FROM workflow_events
            WHERE ticket_id = ?
            ORDER BY created_at ASC, id ASC
        """, (ticket_id,))

        return [dict(row) for row in cursor.fetchall()]

    finally:
        connection.close()


def update_ticket_status(ticket_id, new_status):

    allowed_statuses = (
        "Open",
        "In Progress",
        "Resolved"
    )

    if new_status not in allowed_statuses:
        return False

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                status,
                escalation_status,
                priority,
                urgency
            FROM tickets
            WHERE id = ?
        """, (ticket_id,))

        ticket = cursor.fetchone()

        if not ticket:
            return False

        old_status = ticket["status"]
        old_escalation = ticket["escalation_status"]
        priority = ticket["priority"]
        urgency = ticket["urgency"]

        # Prevent duplicate status updates.
        if old_status == new_status:
            return False

        # Reset escalation when the ticket is resolved.
        if new_status == "Resolved":

            new_escalation = "Normal"

        # Automatically reconsider escalation when a
        # resolved ticket is reopened.
        elif (
            old_status == "Resolved"
            and new_status in ("Open", "In Progress")
        ):

            if priority == "High" or urgency == "High":
                new_escalation = "Escalated"
            else:
                new_escalation = "Normal"

        else:

            new_escalation = old_escalation

        # Update ticket status and escalation together.
        cursor.execute("""
            UPDATE tickets
            SET status = ?,
                escalation_status = ?
            WHERE id = ?
        """, (
            new_status,
            new_escalation,
            ticket_id
        ))

        # Record status change.
        record_workflow_event(
            cursor,
            ticket_id,
            "STATUS_CHANGED",
            f"Ticket status changed from {old_status} to {new_status}.",
            actor="Support Agent",
            old_value=old_status,
            new_value=new_status
        )

        # Record escalation changes.
        if old_escalation != new_escalation:

            if new_escalation == "Escalated":

                description = (
                    "High-priority or high-urgency ticket "
                    "automatically re-escalated after reopening."
                )

            else:

                description = (
                    "Escalation status reset after ticket resolution."
                )

            record_workflow_event(
                cursor,
                ticket_id,
                "ESCALATION_UPDATED",
                description,
                actor="System",
                old_value=old_escalation,
                new_value=new_escalation
            )

        connection.commit()

        return True

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_ticket_ai_recommendation(ticket_id):

    ticket = get_ticket_by_id(ticket_id)

    if not ticket:
        return {
            "success": False,
            "error": "Ticket not found."
        }

    # Prepare local recommendation as fallback.
    local_recommendation = generate_agent_recommendation(ticket)

    try:
        from ai_engine.gemini_service import generate_ticket_recommendation

        ai_result = generate_ticket_recommendation(ticket)

        if ai_result.get("success") and ai_result.get("response"):

            ai_text = ai_result["response"]

            recommendation = {
                "recommended_action": "",
                "resolution_approach": "",
                "escalation_recommendation": "",
                "assigned_team": ticket.get("assigned_team"),
                "ticket_subject": ticket.get("subject"),
                "knowledge_base": local_recommendation.get(
                    "knowledge_base", {}
                )
            }

            current_section = None

            for line in ai_text.splitlines():

                cleaned_line = line.strip().strip("*# ").strip()
                lower_line = cleaned_line.lower()

                if lower_line.startswith("recommended action:"):
                    current_section = "recommended_action"
                    cleaned_line = cleaned_line.split(":", 1)[1].strip()

                elif lower_line.startswith("resolution approach:"):
                    current_section = "resolution_approach"
                    cleaned_line = cleaned_line.split(":", 1)[1].strip()

                elif lower_line.startswith("escalation recommendation:"):
                    current_section = "escalation_recommendation"
                    cleaned_line = cleaned_line.split(":", 1)[1].strip()

                if current_section and cleaned_line:
                    if recommendation[current_section]:
                        recommendation[current_section] += "\n" + cleaned_line
                    else:
                        recommendation[current_section] = cleaned_line

            # Preserve local fallback for missing AI sections.
            for field in (
                "recommended_action",
                "resolution_approach",
                "escalation_recommendation"
            ):
                if not recommendation[field]:
                    recommendation[field] = local_recommendation.get(field, "")

            return {
                "success": True,
                "ticket_id": ticket_id,
                "recommendation": recommendation
            }

    except Exception as error:
        print("Gemini recommendation fallback:", error)

    # Return local recommendation if Gemini is unavailable.
    return {
        "success": True,
        "ticket_id": ticket_id,
        "recommendation": local_recommendation
    }
    
def delete_ticket(ticket_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM tickets WHERE id = ?",
            (ticket_id,)
        )

        if not cursor.fetchone():
            return False

        cursor.execute(
            "DELETE FROM conversations WHERE ticket_id = ?",
            (ticket_id,)
        )

        cursor.execute(
            "DELETE FROM tickets WHERE id = ?",
            (ticket_id,)
        )

        connection.commit()

        return cursor.rowcount > 0

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
