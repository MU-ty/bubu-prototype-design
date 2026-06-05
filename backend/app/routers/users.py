from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import ClassRoom, StudentEnrollment, TeacherClassSubject, User
from app.security import get_current_user, require_teacher

router = APIRouter(tags=["users"])


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    payload = {
        "id": str(user.id),
        "account": user.account,
        "name": user.name,
        "role": user.role,
        "school": user.school.name if user.school else None,
    }
    if user.role == "teacher":
        links = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id).all()
        payload["classes"] = [
            {
                "id": str(link.class_id),
                "name": link.class_.name,
                "subject": link.subject,
                "studentCount": link.class_.student_count,
            }
            for link in links
        ]
    else:
        enrollment = db.query(StudentEnrollment).filter(StudentEnrollment.student_id == user.id).first()
        if enrollment:
            payload["classId"] = str(enrollment.class_id)
            payload["className"] = enrollment.class_.name
    return payload


@router.get("/me/classes")
def my_classes(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    links = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id).all()
    return [
        {
            "id": str(link.class_id),
            "name": link.class_.name,
            "subject": link.subject,
            "studentCount": link.class_.student_count,
        }
        for link in links
    ]
