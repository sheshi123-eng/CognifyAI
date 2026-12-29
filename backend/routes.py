
from flask import Blueprint, jsonify, request

from backend.ticket_service import (
    create_ticket,
    get_all_tickets,
    get_ticket_by_id,
    get_ticket_workflow_history,
    update_ticket_status,
    get_ticket_ai_recommendation,
    delete_ticket
)

from backend.chat_service import (
    create_conversation,
    get_all_conversations,
    get_conversation,
    get_conversation_messages,
    send_chat_message,
    create_ticket_from_conversation
)


api = Blueprint("api", __name__)


# ==========================================
# 1. API TEST
# ==========================================

@api.route("/test", methods=["GET"])
def test_api():
    return jsonify({
        "success": True,
        "message": "CognifyAI API is working."
    }), 200


# ==========================================
# 2. CREATE TICKET
# ==========================================

@api.route("/tickets", methods=["POST"])
def create_new_ticket():

    data = request.get_json(silent=True) or {}

    customer_name = data.get("customer_name")
    email = data.get("email")
    subject = data.get("subject")
    description = data.get("description")

    if not customer_name or not subject or not description:
        return jsonify({
            "success": False,
            "error": "Customer name, subject and description are required."
        }), 400

    try:
        ticket_id = create_ticket(
            customer_name,
            email,
            subject,
            description
        )

        return jsonify({
            "success": True,
            "message": "Ticket created successfully.",
            "ticket_id": ticket_id
        }), 201

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ==========================================
# 3. GET ALL TICKETS
# ==========================================

@api.route("/tickets", methods=["GET"])
def get_tickets():

    status = request.args.get("status")
    priority = request.args.get("priority")
    category = request.args.get("category")

    allowed_statuses = ("Open", "In Progress", "Resolved")
    allowed_priorities = ("High", "Medium", "Low")
    allowed_categories = (
        "Order", "Payment", "Technical", "Account", "General"
    )

    if status and status not in allowed_statuses:
        return jsonify({
            "success": False,
            "error": "Invalid ticket status."
        }), 400

    if priority and priority not in allowed_priorities:
        return jsonify({
            "success": False,
            "error": "Invalid ticket priority."
        }), 400

    if category and category not in allowed_categories:
        return jsonify({
            "success": False,
            "error": "Invalid ticket category."
        }), 400

    tickets = get_all_tickets(
        status=status,
        priority=priority,
        category=category
    )

    return jsonify({
        "success": True,
        "count": len(tickets),
        "tickets": tickets
    }), 200


# ==========================================
# 4. GET TICKET BY ID
# ==========================================

@api.route("/tickets/<int:ticket_id>", methods=["GET"])
def get_ticket(ticket_id):

    ticket = get_ticket_by_id(ticket_id)

    if not ticket:
        return jsonify({
            "success": False,
            "error": "Ticket not found."
        }), 404

    return jsonify({
        "success": True,
        "ticket": ticket
    }), 200


# ==========================================
# 5. GET TICKET WORKFLOW HISTORY
# ==========================================

@api.route("/tickets/<int:ticket_id>/history", methods=["GET"])
def get_ticket_history(ticket_id):

    ticket = get_ticket_by_id(ticket_id)

    if not ticket:
        return jsonify({
            "success": False,
            "error": "Ticket not found."
        }), 404

    history = get_ticket_workflow_history(ticket_id)

    return jsonify({
        "success": True,
        "ticket_id": ticket_id,
        "history": history
    }), 200


# ==========================================
# 6. UPDATE TICKET STATUS
# ==========================================

@api.route("/tickets/<int:ticket_id>/status", methods=["PATCH"])
def change_ticket_status(ticket_id):

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    allowed_statuses = (
        "Open",
        "In Progress",
        "Resolved"
    )

    if new_status not in allowed_statuses:
        return jsonify({
            "success": False,
            "error": "Invalid status. Use Open, In Progress or Resolved."
        }), 400

    ticket = get_ticket_by_id(ticket_id)

    if not ticket:
        return jsonify({
            "success": False,
            "error": "Ticket not found."
        }), 404

    updated = update_ticket_status(ticket_id, new_status)

    if not updated:
        return jsonify({
            "success": False,
            "error": "Ticket status was not changed."
        }), 400

    return jsonify({
        "success": True,
        "message": "Ticket status updated successfully.",
        "ticket": get_ticket_by_id(ticket_id)
    }), 200


# ==========================================
# 7. GET AGENT ASSIST RECOMMENDATION
# ==========================================

@api.route("/tickets/<int:ticket_id>/recommendation", methods=["GET"])
def get_ticket_recommendation(ticket_id):

    recommendation = get_ticket_ai_recommendation(ticket_id)

    if not recommendation["success"]:
        return jsonify(recommendation), 404

    return jsonify(recommendation), 200


# ==========================================
# 8. DELETE TICKET
# ==========================================

@api.route("/tickets/<int:ticket_id>", methods=["DELETE"])
def remove_ticket(ticket_id):

    deleted = delete_ticket(ticket_id)

    if not deleted:
        return jsonify({
            "success": False,
            "error": "Ticket not found."
        }), 404

    return jsonify({
        "success": True,
        "message": "Ticket deleted successfully."
    }), 200


# ==========================================
# 9. CREATE CHAT CONVERSATION
# ==========================================

@api.route("/chat/conversations", methods=["POST"])
def start_chat_conversation():

    data = request.get_json(silent=True) or {}

    customer_name = data.get("customer_name")
    email = data.get("email")

    if not customer_name or not customer_name.strip():
        return jsonify({
            "success": False,
            "error": "Customer name is required."
        }), 400

    try:
        conversation = create_conversation(
            customer_name,
            email
        )

        return jsonify({
            "success": True,
            "message": "Conversation created successfully.",
            "conversation": conversation
        }), 201

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ==========================================
# 10. GET ALL CHAT CONVERSATIONS
# ==========================================

@api.route("/chat/conversations", methods=["GET"])
def list_chat_conversations():

    conversations = get_all_conversations()

    return jsonify({
        "success": True,
        "count": len(conversations),
        "conversations": conversations
    }), 200


# ==========================================
# 11. GET CONVERSATION AND MESSAGES
# ==========================================

@api.route("/chat/conversations/<int:conversation_id>", methods=["GET"])
def retrieve_chat_conversation(conversation_id):

    conversation = get_conversation(conversation_id)

    if not conversation:
        return jsonify({
            "success": False,
            "error": "Conversation not found."
        }), 404

    messages = get_conversation_messages(conversation_id)

    return jsonify({
        "success": True,
        "conversation": conversation,
        "messages": messages
    }), 200


# ==========================================
# 12. SEND CHAT MESSAGE
# ==========================================

@api.route(
    "/chat/conversations/<int:conversation_id>/messages",
    methods=["POST"]
)
def send_message(conversation_id):

    data = request.get_json(silent=True) or {}
    message = data.get("message")

    if not message or not message.strip():
        return jsonify({
            "success": False,
            "error": "Message cannot be empty."
        }), 400

    try:
        result = send_chat_message(
            conversation_id,
            message
        )

        if not result["success"]:
            return jsonify(result), 400

        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ==========================================
# 13. CREATE TICKET FROM CHAT
# ==========================================

@api.route(
    "/chat/conversations/<int:conversation_id>/ticket",
    methods=["POST"]
)
def convert_chat_to_ticket(conversation_id):

    try:
        result = create_ticket_from_conversation(
            conversation_id
        )

        if not result["success"]:
            status_code = (
                404
                if result.get("error") == "Conversation not found."
                else 400
            )

            return jsonify(result), status_code

        return jsonify(result), 201

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500
