import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import ClassSession, TeacherClassSubject, User
from app.security import require_teacher

router = APIRouter(prefix="/class-sessions", tags=["class-sessions"])


class StartSessionBody(BaseModel):
    classId: str | None = None


@router.post("/start")
def start_session(body: StartSessionBody, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    class_id = uuid.UUID(body.classId) if body.classId else None
    if not class_id:
        link = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id).first()
        if not link:
            raise HTTPException(404, detail={"code": "NO_CLASS", "message": "未找到任教班级"})
        class_id = link.class_id
    db.query(ClassSession).filter(
        ClassSession.teacher_id == user.id, ClassSession.status == "active"
    ).update({"status": "ended"})
    sess = ClassSession(teacher_id=user.id, class_id=class_id, status="active")
    db.add(sess)
    db.commit()
    return {"sessionId": str(sess.id), "classId": str(class_id)}


@router.get("/active")
def active_session(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.teacher_id == user.id, ClassSession.status == "active")
        .first()
    )
    if not sess:
        return None
    return {"sessionId": str(sess.id), "classId": str(sess.class_id), "currentPage": sess.current_page}
