
def classify_ticket(subject, description):
    text = f"{subject} {description}".lower()

    # ----------------------------------
    # 1. CATEGORY CLASSIFICATION
    # ----------------------------------

    category_keywords = {
        "Order": [
            "order", "delivery", "shipment", "tracking"
        ],
        "Payment": [
            "payment", "refund", "transaction",
            "money", "billing", "charged"
        ],
        "Technical": [
            "error", "crash", "bug", "not working",
            "technical", "system failure"
        ],
        "Account": [
            "password", "login", "account", "profile"
        ]
    }

    category = "General"
    category_matches = 0

    for name, keywords in category_keywords.items():
        matches = sum(1 for word in keywords if word in text)

        if matches > category_matches:
            category = name
            category_matches = matches

    # ----------------------------------
    # 2. PRIORITY CLASSIFICATION
    # ----------------------------------

    high_priority_keywords = [
        "urgent", "immediately", "critical",
        "fraud", "security", "account hacked",
        "not working", "crash", "failed",
        "double charged", "charged twice",
        "deducted twice", "unauthorized"
    ]

    low_priority_keywords = [
        "question", "how to", "information",
        "general enquiry", "just checking"
    ]

    if any(word in text for word in high_priority_keywords):
        priority = "High"

    elif any(word in text for word in low_priority_keywords):
        priority = "Low"

    else:
        priority = "Medium"

    # ----------------------------------
    # 3. SENTIMENT ANALYSIS
    # ----------------------------------

    negative_keywords = [
        "angry", "frustrated", "disappointed",
        "unhappy", "terrible", "worst",
        "poor service", "not satisfied",
        "waste of time", "ridiculous",

        # Payment-related complaints
        "deducted twice",
        "charged twice",
        "double charged",
        "money deducted",
        "payment failed",
        "transaction failed",
        "need a refund",
        "incorrectly charged",
        "charged but",
        "not received",
        "payment unsuccessful",
        "refund not received",
        "wrong amount charged",
        "unauthorized charge"
    ]

    positive_keywords = [
        "thank you", "great service", "excellent",
        "happy", "satisfied", "appreciate",
        "wonderful", "resolved successfully"
    ]

    if any(word in text for word in negative_keywords):
        sentiment = "Negative"

    elif any(word in text for word in positive_keywords):
        sentiment = "Positive"

    else:
        sentiment = "Neutral"

    # ----------------------------------
    # 4. URGENCY DETECTION
    # ----------------------------------

    urgency_keywords = [
        "urgent", "immediately", "as soon as possible",
        "critical", "emergency", "right now",
        "cannot wait", "account hacked"
    ]

    if any(word in text for word in urgency_keywords):
        urgency = "High"

    elif priority == "High":
        urgency = "Medium"

    else:
        urgency = "Low"

    # ----------------------------------
    # 5. CLASSIFICATION CONFIDENCE
    # ----------------------------------

    if category == "General":
        confidence = 60

    elif category_matches >= 2:
        confidence = 95

    else:
        confidence = 85

    # ----------------------------------
    # 6. RETURN CLASSIFICATION RESULTS
    # ----------------------------------

    return {
        "category": category,
        "priority": priority,
        "sentiment": sentiment,
        "urgency": urgency,
        "confidence": confidence
    }
