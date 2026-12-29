
import sqlite3
from config import Config


def get_connection():
    connection = sqlite3.connect(Config.DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        # ==========================================
        # 1. TICKETS TABLE
        # ==========================================

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                email TEXT,
                subject TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT DEFAULT 'General',
                priority TEXT DEFAULT 'Medium',
                status TEXT DEFAULT 'Open',
                assigned_team TEXT DEFAULT 'General Support',
                escalation_status TEXT DEFAULT 'Normal',
                ai_summary TEXT,
                sentiment TEXT DEFAULT 'Neutral',
                urgency TEXT DEFAULT 'Low',
                confidence INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # ==========================================
        # 2. LEGACY CONVERSATIONS TABLE
        # Preserve existing data and functionality.
        # ==========================================

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS conversations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticket_id INTEGER,
                customer_name TEXT,
                message TEXT NOT NULL,
                response TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ticket_id) REFERENCES tickets(id)
            )
        """)

        # ==========================================
        # 3. TICKET DATABASE MIGRATIONS
        # ==========================================

        columns = {
            row["name"]
            for row in cursor.execute(
                "PRAGMA table_info(tickets)"
            ).fetchall()
        }

        migrations = {
            "escalation_status": (
                "ALTER TABLE tickets "
                "ADD COLUMN escalation_status TEXT DEFAULT 'Normal'"
            ),
            "ai_summary": (
                "ALTER TABLE tickets "
                "ADD COLUMN ai_summary TEXT"
            ),
            "sentiment": (
                "ALTER TABLE tickets "
                "ADD COLUMN sentiment TEXT DEFAULT 'Neutral'"
            ),
            "urgency": (
                "ALTER TABLE tickets "
                "ADD COLUMN urgency TEXT DEFAULT 'Low'"
            ),
            "confidence": (
                "ALTER TABLE tickets "
                "ADD COLUMN confidence INTEGER DEFAULT 0"
            )
        }

        for column_name, migration_sql in migrations.items():
            if column_name not in columns:
                cursor.execute(migration_sql)
                print(
                    f"Database migration completed: {column_name}"
                )

        cursor.execute("""
            UPDATE tickets
            SET escalation_status = CASE
                WHEN priority = 'High' THEN 'Escalated'
                ELSE 'Normal'
            END
            WHERE escalation_status IS NULL
        """)

        # ==========================================
        # 4. WORKFLOW EVENTS TABLE
        # ==========================================

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS workflow_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticket_id INTEGER NOT NULL,
                event_type TEXT NOT NULL,
                event_description TEXT NOT NULL,
                actor TEXT DEFAULT 'System',
                old_value TEXT,
                new_value TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ticket_id)
                    REFERENCES tickets(id)
                    ON DELETE CASCADE
            )
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_workflow_events_ticket_id
            ON workflow_events(ticket_id)
        """)

        # ==========================================
        # 5. CHAT CONVERSATION SESSIONS
        # One record represents one chat session.
        # ==========================================

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS conversation_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                email TEXT,
                status TEXT DEFAULT 'Open',
                ticket_id INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ticket_id)
                    REFERENCES tickets(id)
                    ON DELETE SET NULL
            )
        """)

        # ==========================================
        # 6. CHAT CONVERSATION MESSAGES
        # Stores every customer and assistant message.
        # ==========================================

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS conversation_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id INTEGER NOT NULL,
                sender TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversation_sessions(id)
                    ON DELETE CASCADE
            )
        """)

        # ==========================================
        # 7. CHAT DATABASE INDEXES
        # ==========================================

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_conversation_messages_session
            ON conversation_messages(conversation_id)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_conversation_sessions_updated
            ON conversation_sessions(updated_at)
        """)

        connection.commit()

        print("CognifyAI database initialized successfully.")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
