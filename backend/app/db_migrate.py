"""Idempotent additive schema migrations for the no-migrations dev setup.

`Base.metadata.create_all()` creates *new* tables but never alters existing ones.
These `ADD COLUMN IF NOT EXISTS` statements upgrade existing local Postgres
databases without dropping data. Safe to run on every startup.
"""
from sqlalchemy import text

from app.database import engine

_ADD_COLUMN_STATEMENTS = [
    # users
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(32)",
    # courseware_pages images
    "ALTER TABLE courseware_pages ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)",
    "ALTER TABLE courseware_pages ADD COLUMN IF NOT EXISTS width INTEGER",
    "ALTER TABLE courseware_pages ADD COLUMN IF NOT EXISTS height INTEGER",
    # practice_sessions lifecycle
    "ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS answer_mode VARCHAR(30) DEFAULT 'handwriting'",
    "ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS duration_seconds INTEGER",
    "ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS deadline TIMESTAMPTZ",
    "ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS lecture_state_json JSONB",
    "ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ",
    # practice_submissions grading
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS media_urls JSONB",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS is_correct BOOLEAN",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS review_status VARCHAR(30) DEFAULT 'pending'",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS error_tags JSONB",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS ai_feedback TEXT",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS ai_confidence DOUBLE PRECISION",
    "ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS graded_at TIMESTAMPTZ",
    # submission_answers (homework) grading
    "ALTER TABLE submission_answers ADD COLUMN IF NOT EXISTS error_tags JSONB",
    "ALTER TABLE submission_answers ADD COLUMN IF NOT EXISTS ai_confidence DOUBLE PRECISION",
    "ALTER TABLE submission_answers ADD COLUMN IF NOT EXISTS graded_at TIMESTAMPTZ",
]


def run_additive_migrations() -> None:
    with engine.begin() as conn:
        for stmt in _ADD_COLUMN_STATEMENTS:
            conn.execute(text(stmt))
