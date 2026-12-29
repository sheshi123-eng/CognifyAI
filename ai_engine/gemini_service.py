
from google import genai
from config import Config


def get_gemini_client():
    api_key = Config.GEMINI_API_KEY

    if not api_key:
        raise ValueError(
            "Gemini API key is missing. Check your .env file."
        )

    return genai.Client(api_key=api_key)


def generate_ai_response(prompt):
    try:
        client = get_gemini_client()

        response = client.models.generate_content(
            model=Config.GEMINI_MODEL,
            contents=prompt
        )

        return {
            "success": True,
            "response": response.text
        }

    except Exception as error:
        return {
            "success": False,
            "error": str(error)
        }


def generate_ticket_summary(subject, description):
    prompt = f"""
    You are an intelligent customer support assistant.

    Analyze the following support ticket and provide a
    concise summary in 2-3 sentences.

    Subject: {subject}

    Description: {description}

    Provide only the summary.
    """

    return generate_ai_response(prompt)


def generate_ticket_recommendation(ticket):
    prompt = f"""
    You are an experienced customer support operations assistant.

    Analyze the following support ticket and recommend
    practical next steps for the support agent.

    Ticket Information:
    Customer: {ticket.get('customer_name', 'Not provided')}
    Subject: {ticket.get('subject', 'Not provided')}
    Description: {ticket.get('description', 'Not provided')}
    Category: {ticket.get('category', 'Not classified')}
    Priority: {ticket.get('priority', 'Not classified')}
    Assigned Team: {ticket.get('assigned_team', 'Not assigned')}
    Current Status: {ticket.get('status', 'Open')}
    Escalation Status: {ticket.get('escalation_status', 'Normal')}

    Return your recommendation using these headings:

    Recommended Action:
    Give the immediate action the support agent should take.

    Resolution Approach:
    Explain the practical steps to investigate and resolve the issue.

    Escalation Recommendation:
    State whether escalation is recommended and explain why.

    Important:
    - Be specific to the customer's issue.
    - Do not invent company policies or actions already completed.
    - Do not claim the issue is resolved without evidence.
    - Keep the response clear and concise.
    """

    return generate_ai_response(prompt)
