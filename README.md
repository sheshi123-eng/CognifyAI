# CognifyAI – Support Intelligence

CognifyAI is an AI-powered customer support management application built with Flask, Python, SQLite, and the Gemini API. It helps support teams organize customer tickets, understand customer issues, prioritize requests, and manage resolutions.

## Features

- **Ticket Management:** Create, view, search, filter, update, and delete support tickets.
- **AI Ticket Classification:** Automatically identify ticket categories and assign support teams.
- **Priority Detection:** Identify high-priority tickets and escalation requirements.
- **Sentiment Analysis:** Determine customer sentiment.
- **Urgency Detection:** Identify urgent customer issues.
- **AI Ticket Summaries:** Generate concise summaries of customer problems.
- **Agent Assist:** Provide recommended actions and resolution guidance.
- **Workflow History:** Track ticket status changes and escalation events.
- **Analytics Dashboard:** View ticket statistics, categories, priorities, sentiment, urgency, and team workload.
- **Chat Interface:** Interact with the application's support chat functionality.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, Flask |
| Frontend | HTML, CSS, JavaScript |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Data Visualization | Chart.js |
| API Communication | REST APIs |

## Project Structure

```text
CognifyAI/
│
├── ai_engine/
├── automation/
├── backend/
├── database/
├── docs/
├── frontend/
├── static/
│   ├── css/
│   └── js/
├── templates/
├── .env
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CognifyAI
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
SECRET_KEY=your_secret_key
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace the placeholder values with your own credentials. Never commit your `.env` file or expose API keys.

### 5. Initialize the database

```bash
python -c "from database.db import initialize_database; initialize_database()"
```

### 6. Run the application

Use the Flask startup command configured in your project. For the current local setup:

```bash
python app.py
```

Open:

```text
http://127.0.0.1:5000
```

## Security

- API keys and secret values should be stored in environment variables.
- The `.env` file, virtual environment, and local database files should not be committed to GitHub.

## Project Status

CognifyAI is an ongoing portfolio project focused on AI-assisted customer support operations, ticket management, and support workflow automation.