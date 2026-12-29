
def assign_support_team(category):
    team_mapping = {
        "Order": "Order Support",
        "Payment": "Billing Support",
        "Technical": "Technical Support",
        "Account": "Account Support",
        "General": "General Support"
    }

    return team_mapping.get(category, "General Support")


def determine_ticket_action(priority):
    if priority == "High":
        return {
            "action": "Escalate",
            "message": "High-priority ticket requires immediate attention."
        }

    return {
        "action": "Standard Processing",
        "message": "Ticket added to the normal support queue."
    }


def generate_ticket_summary(ticket):
    customer = ticket.get("customer_name", "Customer")
    subject = ticket.get("subject", "Support request")
    category = ticket.get("category", "General")
    priority = ticket.get("priority", "Medium")
    team = ticket.get("assigned_team", "General Support")

    return (
        f"{customer} submitted a {category.lower()} support request "
        f"regarding '{subject}'. The ticket is classified as "
        f"{priority} priority and assigned to {team}."
    )


# Local knowledge base
KNOWLEDGE_BASE = {
    "Payment": [
        {
            "title": "Payment deducted but order failed",
            "keywords": [
                "deducted",
                "payment failed",
                "transaction failed"
            ],
            "guidance": (
                "Verify the transaction ID and payment gateway status. "
                "Check whether the amount was settled or reversed. "
                "Follow the refund procedure if the payment was captured."
            )
        },
        {
            "title": "Duplicate payment",
            "keywords": [
                "double charged",
                "charged twice",
                "deducted twice"
            ],
            "guidance": (
                "Compare transaction IDs and timestamps. Confirm whether "
                "both transactions were successful before initiating a refund."
            )
        }
    ],
    "Order": [
        {
            "title": "Delayed order",
            "keywords": [
                "delayed",
                "late delivery",
                "not delivered"
            ],
            "guidance": (
                "Verify order status, dispatch information and tracking "
                "updates. Contact the fulfilment team if the order is delayed."
            )
        },
        {
            "title": "Order cancellation",
            "keywords": [
                "cancel order",
                "cancellation"
            ],
            "guidance": (
                "Check the current order status and cancellation eligibility. "
                "Confirm whether a refund is required."
            )
        }
    ],
    "Technical": [
        {
            "title": "Application error",
            "keywords": [
                "error",
                "crash",
                "not working",
                "bug"
            ],
            "guidance": (
                "Reproduce the issue, record the error message and identify "
                "the affected application component. Escalate unresolved defects."
            )
        }
    ],
    "Account": [
        {
            "title": "Account access issue",
            "keywords": [
                "login",
                "password",
                "locked",
                "cannot access"
            ],
            "guidance": (
                "Verify the account identity using the approved procedure. "
                "Check account status and guide the customer through recovery."
            )
        }
    ],
    "General": [
        {
            "title": "General customer enquiry",
            "keywords": [],
            "guidance": (
                "Review the customer's request, collect missing information "
                "and route it to the appropriate support team."
            )
        }
    ]
}


def search_knowledge_base(ticket):
    category = ticket.get("category", "General")
    subject = ticket.get("subject", "")
    description = ticket.get("description", "")

    search_text = f"{subject} {description}".lower()

    articles = KNOWLEDGE_BASE.get(
        category,
        KNOWLEDGE_BASE["General"]
    )

    best_article = None
    highest_score = 0

    for article in articles:
        score = 0

        for keyword in article["keywords"]:
            if keyword in search_text:
                # Longer, more specific phrases receive more weight.
                score += len(keyword.split())

        if score > highest_score:
            highest_score = score
            best_article = article

    if best_article:
        return {
            "article_title": best_article["title"],
            "guidance": best_article["guidance"],
            "source": "Local Knowledge Base",
            "matched": True
        }

    fallback = articles[0]

    return {
        "article_title": fallback["title"],
        "guidance": fallback["guidance"],
        "source": "Local Knowledge Base",
        "matched": False
    }


def generate_agent_recommendation(ticket):
    category = ticket.get("category", "General")
    priority = ticket.get("priority", "Medium")
    sentiment = ticket.get("sentiment", "Neutral")
    urgency = ticket.get("urgency", "Low")
    subject = ticket.get("subject", "the reported issue")
    team = ticket.get("assigned_team", "General Support")

    recommendations = {
        "Payment": (
            "Review the transaction details and verify the payment "
            "status before initiating any refund or correction."
        ),
        "Order": (
            "Check the order status, shipment information and delivery "
            "updates. Identify any delay or fulfilment issue."
        ),
        "Technical": (
            "Reproduce the reported issue, inspect relevant error "
            "messages and verify the affected application functionality."
        ),
        "Account": (
            "Verify the account issue and follow the appropriate "
            "account recovery or access troubleshooting procedure."
        ),
        "General": (
            "Review the customer's request, gather any missing "
            "information and identify the appropriate resolution."
        )
    }

    resolution = recommendations.get(
        category,
        recommendations["General"]
    )

    knowledge = search_knowledge_base(ticket)

    if priority == "High" or urgency == "High":
        action = (
            "Prioritize this ticket and arrange prompt review "
            "by the assigned support team."
        )
        escalation = (
            "Escalation is recommended because the ticket has "
            "high priority or urgency."
        )
    else:
        action = (
            "Review the ticket and process it through the "
            "standard support workflow."
        )
        escalation = (
            "Immediate escalation is not indicated by the "
            "current classification."
        )

    if sentiment == "Negative":
        action += (
            " Acknowledge the customer's frustration and "
            "communicate clearly."
        )

    return {
        "recommended_action": action,
        "resolution_approach": resolution,
        "escalation_recommendation": escalation,
        "assigned_team": team,
        "ticket_subject": subject,
        "knowledge_base": knowledge
    }
