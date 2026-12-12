import os
import psycopg


def get_connection():
    return psycopg.connect(os.environ["DATABASE_URL"])


def init_db() -> None:
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS patients (
                id UUID PRIMARY KEY,
                name TEXT NOT NULL,
                age INTEGER NOT NULL,
                sex_male BOOLEAN NOT NULL,
                site_of_onset TEXT NOT NULL,
                months_since_onset NUMERIC NOT NULL,
                q1_speech INTEGER NOT NULL,
                q2_salivation INTEGER NOT NULL,
                q3_swallowing INTEGER NOT NULL,
                r1_dyspnea INTEGER NOT NULL,
                r2_orthopnea INTEGER NOT NULL,
                base_weight_kg NUMERIC NOT NULL,
                fvc_percent NUMERIC NOT NULL,
                svc_percent NUMERIC NOT NULL,
                riluzole_use BOOLEAN NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        """)
