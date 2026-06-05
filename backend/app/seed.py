"""Seed database with demo school, users, classes, questions."""

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.data.question_bank import QUESTION_SEEDS
from app.database import Base, SessionLocal, engine
from app.models.entities import (
    ClassRoom,
    Homework,
    HomeworkQuestion,
    Question,
    School,
    StudentEnrollment,
    TeacherClassSubject,
    User,
)
from app.security import hash_password

# Fixed UUIDs for reproducible demo
SCHOOL_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
CLASS_IDS = {
    "c1": uuid.UUID("22222222-2222-2222-2222-222222222201"),
    "c2": uuid.UUID("22222222-2222-2222-2222-222222222202"),
    "c3": uuid.UUID("22222222-2222-2222-2222-222222222203"),
}
TEACHER_IDS = {
    "wangsy": uuid.UUID("33333333-3333-3333-3333-333333333301"),
    "liwq": uuid.UUID("33333333-3333-3333-3333-333333333302"),
}
STUDENT_IDS = [
    uuid.UUID("44444444-4444-4444-4444-444444444401"),
    uuid.UUID("44444444-4444-4444-4444-444444444402"),
    uuid.UUID("44444444-4444-4444-4444-444444444403"),
]


def init_db():
    Base.metadata.create_all(bind=engine)


def seed(db: Session):
    if db.query(School).first():
        print("Database already seeded, skipping.")
        return

    school = School(id=SCHOOL_ID, name="光明中学")
    db.add(school)

    classes = [
        ClassRoom(id=CLASS_IDS["c1"], school_id=SCHOOL_ID, name="五 (1) 班", grade="五年级", student_count=45),
        ClassRoom(id=CLASS_IDS["c2"], school_id=SCHOOL_ID, name="五 (2) 班", grade="五年级", student_count=43),
        ClassRoom(id=CLASS_IDS["c3"], school_id=SCHOOL_ID, name="五 (3) 班", grade="五年级", student_count=44),
    ]
    db.add_all(classes)

    teachers = [
        User(id=TEACHER_IDS["wangsy"], school_id=SCHOOL_ID, account="wangsy", password_hash=hash_password("bubu123"), name="王老师", role="teacher"),
        User(id=TEACHER_IDS["liwq"], school_id=SCHOOL_ID, account="liwq", password_hash=hash_password("bubu123"), name="李老师", role="teacher"),
    ]
    db.add_all(teachers)

    for tid, ckey in [("wangsy", "c3"), ("wangsy", "c1"), ("liwq", "c2")]:
        db.add(TeacherClassSubject(teacher_id=TEACHER_IDS[tid], class_id=CLASS_IDS[ckey], subject="数学"))

    students = [
        User(id=STUDENT_IDS[0], school_id=SCHOOL_ID, account="stu001", password_hash=hash_password("bubu123"), name="张子涵", role="student"),
        User(id=STUDENT_IDS[1], school_id=SCHOOL_ID, account="stu002", password_hash=hash_password("bubu123"), name="李浩然", role="student"),
        User(id=STUDENT_IDS[2], school_id=SCHOOL_ID, account="stu003", password_hash=hash_password("bubu123"), name="王梓萱", role="student"),
    ]
    db.add_all(students)
    db.add(StudentEnrollment(student_id=STUDENT_IDS[0], class_id=CLASS_IDS["c3"], student_no=1001))
    db.add(StudentEnrollment(student_id=STUDENT_IDS[1], class_id=CLASS_IDS["c3"], student_no=1002))
    db.add(StudentEnrollment(student_id=STUDENT_IDS[2], class_id=CLASS_IDS["c1"], student_no=1003))

    for item in QUESTION_SEEDS:
        db.add(
            Question(
                legacy_id=item["legacy_id"],
                type=item["type"],
                difficulty=item.get("difficulty"),
                content=item["content"],
                lines=item.get("lines"),
                options=item.get("options"),
                answer=item.get("answer"),
                score=item.get("score", 0),
                knowledge_point=item.get("knowledge_point"),
                chapter_id=item.get("chapter_id"),
                source=item.get("source"),
                meta=item.get("meta"),
            )
        )

    db.commit()
    print("Seed complete.")
    print("  Teachers: wangsy / liwq  password: bubu123")
    print("  Students: stu001 / stu002 / stu003  password: bubu123")


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        seed(session)
