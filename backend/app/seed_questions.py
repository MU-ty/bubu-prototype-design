"""Upsert question bank rows into PostgreSQL.

Usage:
    cd backend
    python -m app.seed_questions
"""

from app.data.question_bank import QUESTION_SEEDS
from app.database import SessionLocal
from app.models.entities import Question


def upsert_questions(db) -> tuple[int, int]:
    inserted = 0
    updated = 0
    for item in QUESTION_SEEDS:
        row = db.query(Question).filter(Question.legacy_id == item["legacy_id"]).first()
        if row:
            for key, value in item.items():
                setattr(row, key, value)
            updated += 1
        else:
            db.add(Question(**item))
            inserted += 1
    db.commit()
    return inserted, updated


def main():
    with SessionLocal() as db:
        before = db.query(Question).count()
        inserted, updated = upsert_questions(db)
        after = db.query(Question).count()
    print(f"Question bank upsert complete: +{inserted} new, ~{updated} updated.")
    print(f"Total questions in database: {after} (was {before}).")


if __name__ == "__main__":
    main()
