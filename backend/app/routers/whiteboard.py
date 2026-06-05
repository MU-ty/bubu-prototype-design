import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import (
    ClassSession,
    Courseware,
    PracticeSession,
    PracticeSubmission,
    StudentEnrollment,
    TeacherClassSubject,
    User,
)
from app.security import decode_token, require_teacher
from app.ws.manager import ws_manager

router = APIRouter(prefix="/whiteboard", tags=["whiteboard"])


class LoginBody(BaseModel):
    account: str
    password: str


class PushPracticeBody(BaseModel):
    targetMode: str = "all"
    targetStudentIds: list[str] | None = None
    questions: list[dict] | None = None


class SetPageBody(BaseModel):
    pageNo: int


def _teacher_from_auth(authorization: str | None, db: Session) -> User:
    from app.security import _user_from_token

    token = authorization.replace("Bearer ", "") if authorization else None
    return _user_from_token(token, db)


@router.post("/teachers/login")
def wb_login(body: LoginBody, db: Session = Depends(get_db)):
    from app.routers.auth import login
    from app.schemas.common import LoginBody as LB

    return login(LB(account=body.account, password=body.password, deviceType="teacher"), db)


@router.get("/cloud/resources")
def cloud_resources(
    teacherId: str = Query(...),
    tab: str = Query("courseware"),
    q: str = Query(""),
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    query = db.query(Courseware).filter(Courseware.teacher_id == user.id)
    if q:
        query = query.filter(Courseware.title.ilike(f"%{q}%"))
    items = query.order_by(Courseware.updated_at.desc()).limit(50).all()
    return {
        "items": [
            {
                "id": str(c.id),
                "title": c.title,
                "displayTitle": c.title,
                "type": "courseware",
                "readonly": False,
                "pageCount": c.page_count,
                "hasInteraction": c.has_interaction,
                "ownerTeacherId": str(c.teacher_id),
            }
            for c in items
        ]
    }


@router.get("/sessions/current")
def current_session(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.teacher_id == user.id, ClassSession.status == "active")
        .order_by(ClassSession.started_at.desc())
        .first()
    )
    if not sess:
        links = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id).all()
        if not links:
            raise HTTPException(404, detail={"code": "NO_CLASS", "message": "未找到任教班级"})
        link = max(
            links,
            key=lambda item: db.query(StudentEnrollment)
            .filter(StudentEnrollment.class_id == item.class_id)
            .count(),
        )
        sess = ClassSession(teacher_id=user.id, class_id=link.class_id, status="active")
        db.add(sess)
        db.commit()
        db.refresh(sess)
    return {
        "sessionId": str(sess.id),
        "classId": str(sess.class_id),
        "status": sess.status,
        "currentCoursewareId": str(sess.current_courseware_id) if sess.current_courseware_id else None,
        "currentPage": sess.current_page,
    }


@router.get("/sessions/current/students")
def session_students(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.teacher_id == user.id, ClassSession.status == "active")
        .first()
    )
    if not sess:
        return {"students": []}
    enrollments = db.query(StudentEnrollment).filter(StudentEnrollment.class_id == sess.class_id).all()
    connected = ws_manager.connected_student_ids(str(sess.id))
    students = []
    for en in enrollments:
        sid = str(en.student_id)
        students.append({
            "id": sid,
            "name": en.student.name if en.student else "",
            "status": "online" if sid in connected else "offline",
            "connectionStatus": "online" if sid in connected else "offline",
        })
    return {"students": students}


@router.get("/courseware/{courseware_id}")
def get_courseware(courseware_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    cw = db.query(Courseware).filter(Courseware.id == courseware_id).first()
    if not cw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "课件不存在"})
    return {
        "id": str(cw.id),
        "title": cw.title,
        "pageCount": cw.page_count,
        "pages": cw.deck_json.get("pages", []) if cw.deck_json else [],
    }


@router.post("/courseware/{courseware_id}/page")
async def set_courseware_page(
    courseware_id: uuid.UUID,
    body: SetPageBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.teacher_id == user.id, ClassSession.status == "active")
        .first()
    )
    if not sess:
        raise HTTPException(400, detail={"code": "NO_SESSION", "message": "无活跃课堂"})
    sess.current_courseware_id = courseware_id
    sess.current_page = body.pageNo
    db.commit()
    await ws_manager.broadcast(str(sess.id), {
        "type": "page_changed",
        "coursewareId": str(courseware_id),
        "pageNo": body.pageNo,
    })
    return {"receipt": {"successCount": ws_manager.connection_count(str(sess.id)), "failedCount": 0}}


@router.post("/practices/live/push")
async def push_practice_live(
    body: PushPracticeBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    return await push_practice("live", body, user, db)


@router.post("/practices/{session_id}/push")
async def push_practice(
    session_id: str,
    body: PushPracticeBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    class_sess = (
        db.query(ClassSession)
        .filter(ClassSession.teacher_id == user.id, ClassSession.status == "active")
        .first()
    )
    if not class_sess:
        raise HTTPException(400, detail={"code": "NO_SESSION", "message": "无活跃课堂"})
    practice = PracticeSession(
        class_session_id=class_sess.id,
        teacher_id=user.id,
        status="collecting",
        target_mode=body.targetMode,
        target_student_ids=body.targetStudentIds,
        questions_json=body.questions or [],
        courseware_id=class_sess.current_courseware_id,
        page_no=class_sess.current_page,
    )
    db.add(practice)
    db.commit()
    db.refresh(practice)
    payload = {
        "type": "practice_push",
        "practiceSessionId": str(practice.id),
        "questions": body.questions or [],
        "classSessionId": str(class_sess.id),
    }
    await ws_manager.broadcast(str(class_sess.id), payload)
    return {
        "sessionId": str(practice.id),
        "status": "collecting",
        "receipt": {"successCount": ws_manager.connection_count(str(class_sess.id)), "failedCount": 0},
    }


@router.get("/practices/{session_id}/progress")
def practice_progress(session_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    practice = db.query(PracticeSession).filter(PracticeSession.id == session_id).first()
    if not practice:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "练习不存在"})
    subs = db.query(PracticeSubmission).filter(PracticeSubmission.practice_session_id == practice.id).all()
    return {
        "sessionId": str(practice.id),
        "status": practice.status,
        "submitted": len(subs),
        "submissions": [
            {"studentId": str(s.student_id), "score": s.score, "status": s.status}
            for s in subs
        ],
    }
