
from database.db import get_connection
from ai_engine.classifier import classify_ticket

from automation.workflow import search_knowledge_base
from backend.ticket_service import create_ticket


# ==========================================
# 1. CREATE A NEW CONVERSATION
# ==========================================

def create_conversation(customer_name, email=None):

    customer_name = (customer_name or "").strip()

    if not customer_name:
        raise ValueError("Customer name is required.")

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO conversation_sessions (
                customer_name,
                email,
                status
            )
            VALUES (?, ?, 'Open')
        """, (customer_name, email))

        conversation_id = cursor.lastrowid

        connection.commit()

        return get_conversation(conversation_id)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# ==========================================
# 2. GET ALL CONVERSATIONS
# ==========================================

def get_all_conversations():

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                s.*,
                (
                    SELECT message
                    FROM conversation_messages m
                    WHERE m.conversation_id = s.id
                    ORDER BY m.id DESC
                    LIMIT 1
                ) AS last_message,
                (
                    SELECT COUNT(*)
                    FROM conversation_messages m
                    WHERE m.conversation_id = s.id
                ) AS message_count
            FROM conversation_sessions s
            ORDER BY s.updated_at DESC, s.id DESC
        """)

        return [dict(row) for row in cursor.fetchall()]

    finally:
        connection.close()


# ==========================================
# 3. GET ONE CONVERSATION
# ==========================================

def get_conversation(conversation_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT *
            FROM conversation_sessions
            WHERE id = ?
        """, (conversation_id,))

        conversation = cursor.fetchone()

        return dict(conversation) if conversation else None

    finally:
        connection.close()


# ==========================================
# 4. GET CONVERSATION MESSAGES
# ==========================================

def get_conversation_messages(conversation_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT *
            FROM conversation_messages
            WHERE conversation_id = ?
            ORDER BY id ASC
        """, (conversation_id,))

        return [dict(row) for row in cursor.fetchall()]

    finally:
        connection.close()


# ==========================================
# 5. DETECT UNRESOLVED CUSTOMER ISSUES
# ==========================================

def detect_unresolved_issue(message, knowledge_base_matched):

    message = message.lower()

    unresolved_keywords = [
        "not resolved",
        "still not working",
        "still facing",
        "same problem",
        "problem continues",
        "issue continues",
        "not fixed",
        "did not work",
        "doesn't work",
        "does not work",
        "need human support",
        "talk to agent",
        "speak to agent",
        "contact support",
        "human agent",
        "still having issue"
    ]

    if not knowledge_base_matched:
        return True

    return any(
        keyword in message
        for keyword in unresolved_keywords
    )


# ==========================================
# 6. GENERATE LOCAL KNOWLEDGE BASE RESPONSE
# ==========================================


def generate_chat_response(message):

    classification = classify_ticket(
        message[:100],
        message
    )

    # Search all relevant categories instead of relying
    # only on the classifier's predicted category.
    search_categories = [
        "Payment",
        "Order",
        "Technical",
        "Account",
        "General"
    ]

    knowledge_base = None

    for category in search_categories:

        ticket_data = {
            "subject": message[:100],
            "description": message,
            "category": category,
            "priority": classification["priority"],
            "sentiment": classification.get("sentiment", "Neutral"),
            "urgency": classification.get("urgency", "Low")
        }

        result = search_knowledge_base(ticket_data)

        if result.get("matched"):
            knowledge_base = result
            break

    # Use the classifier's category for the fallback article.
    if knowledge_base is None:

        ticket_data["category"] = classification["category"]

        knowledge_base = search_knowledge_base(ticket_data)

    matched = knowledge_base.get("matched", False)

    if matched:

        response = (
            "I found a relevant Knowledge Base article: "
            f"{knowledge_base['article_title']}\n\n"
            f"{knowledge_base['guidance']}\n\n"
            "Did this help resolve your issue?"
        )

    else:

        response = (
            "I'm sorry, but I couldn't find a relevant "
            "solution in our Knowledge Base.\n\n"
            "Please provide more details about your issue. "
            "If you still need assistance, we can create "
            "a support ticket for our team."
        )

    return {
        "response": response,
        "knowledge_base": knowledge_base,
        "matched": matched,
        "classification": classification
    }


# ==========================================
# 7. SEND CUSTOMER MESSAGE
# ==========================================

def send_chat_message(conversation_id, message):

    message = (message or "").strip()

    if not message:
        raise ValueError("Message cannot be empty.")

    conversation = get_conversation(conversation_id)

    if not conversation:
        return {
            "success": False,
            "error": "Conversation not found."
        }

    if conversation["ticket_id"] is not None:
        return {
            "success": False,
            "error": (
                "A support ticket has already been created "
                "for this conversation."
            )
        }

    if conversation["status"] in ("Resolved", "Ticket Created"):
        return {
            "success": False,
            "error": "This conversation is already closed."
        }

    chat_result = generate_chat_response(message)

    needs_support = detect_unresolved_issue(
        message,
        chat_result["matched"]
    )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Save customer message.
        cursor.execute("""
            INSERT INTO conversation_messages (
                conversation_id,
                sender,
                message
            )
            VALUES (?, 'Customer', ?)
        """, (conversation_id, message))

        customer_message_id = cursor.lastrowid

        # Save assistant response.
        cursor.execute("""
            INSERT INTO conversation_messages (
                conversation_id,
                sender,
                message
            )
            VALUES (?, 'Assistant', ?)
        """, (
            conversation_id,
            chat_result["response"]
        ))

        assistant_message_id = cursor.lastrowid

        new_status = (
            "Unresolved"
            if needs_support
            else "Open"
        )

        cursor.execute("""
            UPDATE conversation_sessions
            SET status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (new_status, conversation_id))

        connection.commit()

        return {
            "success": True,
            "conversation_id": conversation_id,
            "customer_message_id": customer_message_id,
            "assistant_message_id": assistant_message_id,
            "customer_message": message,
            "assistant_message": chat_result["response"],
            "knowledge_base": chat_result["knowledge_base"],
            "knowledge_base_matched": chat_result["matched"],
            "classification": chat_result["classification"],
            "needs_support": needs_support,
            "conversation_status": new_status
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# ==========================================
# 8. CREATE SUPPORT TICKET FROM CONVERSATION
# ==========================================

def create_ticket_from_conversation(conversation_id):

    conversation = get_conversation(conversation_id)

    if not conversation:
        return {
            "success": False,
            "error": "Conversation not found."
        }

    if conversation["ticket_id"] is not None:
        return {
            "success": False,
            "error": "A support ticket already exists for this conversation.",
            "ticket_id": conversation["ticket_id"]
        }

    messages = get_conversation_messages(conversation_id)

    customer_messages = [
        item["message"]
        for item in messages
        if item["sender"] == "Customer"
    ]

    if not customer_messages:
        return {
            "success": False,
            "error": "No customer messages are available."
        }

    subject = customer_messages[0][:100]

    description = "\n\n".join(
        f"Customer: {item['message']}"
        for item in messages
        if item["sender"] == "Customer"
    )

    # Reuse existing ticket creation workflow.
    ticket_id = create_ticket(
        customer_name=conversation["customer_name"],
        email=conversation["email"],
        subject=subject,
        description=description
    )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE conversation_sessions
            SET ticket_id = ?,
                status = 'Ticket Created',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND ticket_id IS NULL
        """, (ticket_id, conversation_id))

        if cursor.rowcount != 1:
            connection.rollback()

            return {
                "success": False,
                "error": "Could not link the ticket to the conversation."
            }

        connection.commit()

        return {
            "success": True,
            "conversation_id": conversation_id,
            "ticket_id": ticket_id,
            "message": (
                "Support ticket created and linked successfully."
            )
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
