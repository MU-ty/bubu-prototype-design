import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import (
    ClassSession,
    Courseware,
    Homework,
    HomeworkQuestion,
    HomeworkSubmission,
    MediaAsset,
    PracticeSession,
    PracticeSubmission,
    StudentEnrollment,
    SubmissionAnswer,
    User,
    WrongBookItem,
)
from app.security import require_student
from app.services.ai_grading import grade_practice_submission
from app.services.homework_grading import auto_grade_submission
from app.services.storage import ext_for_mime, save_bytes
from app.ws.manager import ws_manager

router = APIRouter(prefix="/student", tags=["student"])


class AnswerItem(BaseModel):
    questionNo: int
    questionId: str | None = None
    answer: str | None = None
    mediaUrl: str | None = None


class SubmitHomeworkBody(BaseModel):
    homeworkId: str
    answers: list[AnswerItem]


def _student_class_id(user: User, db: Session) -> uuid.UUID | None:
    en = db.query(StudentEnrollment).filter(StudentEnrollment.student_id == user.id).first()
    return en.class_id if en else None


def _courseware_visible(cw: Courseware, class_id: uuid.UUID, db: Session) -> bool:
    if cw.sync_status != "synced":
        return False
    if cw.class_id is None or cw.class_id == class_id:
        return True
    active = (
        db.query(ClassSession)
        .filter(
            ClassSession.class_id == class_id,
            ClassSession.status == "active",
            ClassSession.current_courseware_id == cw.id,
        )
        .first()
    )
    return active is not None


def _serialize_courseware(cw: Courseware) -> dict:
    deck_pages = (cw.deck_json or {}).get("pages") or []
    pages = []
    for p in sorted(cw.pages, key=lambda x: x.page_no):
        deck_page = deck_pages[p.page_no - 1] if p.page_no - 1 < len(deck_pages) else {}
        slide = deck_page.get("slide") if isinstance(deck_page, dict) else None
        pages.append({
            "pageNo": p.page_no,
            "title": p.title or (deck_page.get("title") if isinstance(deck_page, dict) else None),
            "elements": p.elements_json or [],
            "interaction": p.interaction_json,
            "slide": slide,
        })
    return {
        "id": str(cw.id),
        "title": cw.title,
        "subject": cw.subject or "",
        "grade": cw.grade or "",
        "pageCount": cw.page_count,
        "updatedAt": cw.updated_at.isoformat() if cw.updated_at else "",
        "hasInteraction": cw.has_interaction,
        "pages": pages,
    }


def _get_student_courseware(
    courseware_id: uuid.UUID,
    user: User,
    db: Session,
) -> Courseware:
    class_id = _student_class_id(user, db)
    if not class_id:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "未加入班级"})
    cw = (
        db.query(Courseware)
        .options(joinedload(Courseware.pages))
        .filter(Courseware.id == courseware_id)
        .first()
    )
    if not cw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "课件不存在"})
    if not _courseware_visible(cw, class_id, db):
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "无权访问该课件"})
    return cw


@router.get("/courseware")
def list_student_courseware(user: User = Depends(require_student), db: Session = Depends(get_db)):
    class_id = _student_class_id(user, db)
    if not class_id:
        return {"items": []}
    rows = (
        db.query(Courseware)
        .filter(Courseware.sync_status == "synced")
        .filter((Courseware.class_id == class_id) | (Courseware.class_id.is_(None)))
        .order_by(Courseware.updated_at.desc())
        .limit(50)
        .all()
    )
    items = [
        {
            "id": str(c.id),
            "title": c.title,
            "subject": c.subject or "",
            "grade": c.grade or "",
            "pageCount": c.page_count,
            "updatedAt": c.updated_at.isoformat() if c.updated_at else "",
            "hasInteraction": c.has_interaction,
        }
        for c in rows
    ]
    return {"items": items}


@router.get("/courseware/current")
def current_courseware(user: User = Depends(require_student), db: Session = Depends(get_db)):
    class_id = _student_class_id(user, db)
    if not class_id:
        return {"active": False}
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.class_id == class_id, ClassSession.status == "active")
        .order_by(ClassSession.started_at.desc())
        .first()
    )
    if not sess or not sess.current_courseware_id:
        return {"active": False}
    cw = _get_student_courseware(sess.current_courseware_id, user, db)
    return {
        "active": True,
        "sessionId": str(sess.id),
        "currentPage": sess.current_page,
        **_serialize_courseware(cw),
    }


@router.get("/courseware/{courseware_id}")
def get_student_courseware(
    courseware_id: uuid.UUID,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    cw = _get_student_courseware(courseware_id, user, db)
    return _serialize_courseware(cw)


def _submission_status(sub: HomeworkSubmission | None) -> str:
    if not sub or not sub.submitted_at:
        return "todo"
    if sub.status == "reviewed":
        if any(a.is_correct is False for a in (sub.answers or [])):
            return "need_fix"
        return "reviewed"
    return "submitted"


@router.get("/me")
def student_me(user: User = Depends(require_student), db: Session = Depends(get_db)):
    en = db.query(StudentEnrollment).filter(StudentEnrollment.student_id == user.id).first()
    return {
        "id": str(user.id),
        "name": user.name,
        "account": user.account,
        "classId": str(en.class_id) if en else None,
        "className": en.class_.name if en and en.class_ else None,
    }


@router.get("/homework")
def list_homework(user: User = Depends(require_student), db: Session = Depends(get_db)):
    class_id = _student_class_id(user, db)
    if not class_id:
        return {"items": []}
    hws = (
        db.query(Homework)
        .options(joinedload(Homework.class_))
        .filter(
            Homework.class_id == class_id,
            Homework.status.in_(["published_reviewing", "review_pending", "closed"]),
        )
        .order_by(Homework.published_at.desc())
        .all()
    )
    items = []
    for hw in hws:
        sub = (
            db.query(HomeworkSubmission)
            .options(joinedload(HomeworkSubmission.answers))
            .filter(HomeworkSubmission.homework_id == hw.id, HomeworkSubmission.student_id == user.id)
            .first()
        )
        q_count = db.query(HomeworkQuestion).filter(HomeworkQuestion.homework_id == hw.id).count()
        items.append({
            "id": str(hw.id),
            "name": hw.name,
            "deadline": hw.deadline.isoformat() if hw.deadline else "",
            "questionCount": q_count,
            "status": _submission_status(sub),
            "totalScore": sub.total_score if sub else None,
            "submittedAt": sub.submitted_at.isoformat() if sub and sub.submitted_at else "",
            "submissionId": str(sub.id) if sub else None,
        })
    return {"items": items}


@router.get("/homework/{homework_id}")
def get_homework_detail(homework_id: uuid.UUID, user: User = Depends(require_student), db: Session = Depends(get_db)):
    hw = (
        db.query(Homework)
        .options(joinedload(Homework.questions).joinedload(HomeworkQuestion.question))
        .filter(Homework.id == homework_id)
        .first()
    )
    if not hw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "作业不存在"})
    class_id = _student_class_id(user, db)
    if hw.class_id != class_id:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "无权访问"})
    sub = (
        db.query(HomeworkSubmission)
        .options(joinedload(HomeworkSubmission.answers))
        .filter(HomeworkSubmission.homework_id == hw.id, HomeworkSubmission.student_id == user.id)
        .first()
    )
    questions = []
    for hq in sorted(hw.questions, key=lambda x: x.number):
        q = hq.question
        questions.append({
            "id": str(q.id),
            "no": hq.number,
            "type": q.type,
            "stem": q.content,
            "lines": q.lines or [],
            "options": q.options or [],
            "score": hq.score,
        })
    return {
        "id": str(hw.id),
        "name": hw.name,
        "deadline": hw.deadline.isoformat() if hw.deadline else None,
        "status": _submission_status(sub),
        "totalScore": sub.total_score if sub else None,
        "submittedAt": sub.submitted_at.isoformat() if sub and sub.submitted_at else None,
        "questions": questions,
        "answers": {str(a.question_no): a.answer_text for a in (sub.answers if sub else [])},
    }


@router.post("/homework/submit")
def submit_homework(body: SubmitHomeworkBody, user: User = Depends(require_student), db: Session = Depends(get_db)):
    hw_id = uuid.UUID(body.homeworkId)
    hw = db.query(Homework).filter(Homework.id == hw_id).first()
    if not hw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "作业不存在"})
    class_id = _student_class_id(user, db)
    if hw.class_id != class_id:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "无权提交"})

    sub = (
        db.query(HomeworkSubmission)
        .filter(HomeworkSubmission.homework_id == hw.id, HomeworkSubmission.student_id == user.id)
        .first()
    )
    if not sub:
        sub = HomeworkSubmission(homework_id=hw.id, student_id=user.id)
        db.add(sub)
        db.flush()

    db.query(SubmissionAnswer).filter(SubmissionAnswer.submission_id == sub.id).delete()
    for item in body.answers:
        qid = uuid.UUID(item.questionId) if item.questionId else None
        if not qid:
            hq = db.query(HomeworkQuestion).filter(
                HomeworkQuestion.homework_id == hw.id, HomeworkQuestion.number == item.questionNo
            ).first()
            qid = hq.question_id if hq else None
        db.add(
            SubmissionAnswer(
                submission_id=sub.id,
                question_id=qid,
                question_no=item.questionNo,
                answer_text=item.answer,
                media_url=item.mediaUrl,
            )
        )
    sub.submitted_at = datetime.now(timezone.utc)
    sub.status = "submitted"
    db.flush()
    auto_grade_submission(db, sub)
    db.commit()
    return {
        "submissionId": str(sub.id),
        "status": sub.status,
        "totalScore": sub.total_score,
    }


@router.get("/homework/{homework_id}/result")
def homework_result(homework_id: uuid.UUID, user: User = Depends(require_student), db: Session = Depends(get_db)):
    sub = (
        db.query(HomeworkSubmission)
        .options(joinedload(HomeworkSubmission.answers))
        .filter(HomeworkSubmission.homework_id == homework_id, HomeworkSubmission.student_id == user.id)
        .first()
    )
    if not sub or not sub.submitted_at:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "尚未提交"})
    hw = (
        db.query(Homework)
        .options(joinedload(Homework.questions).joinedload(HomeworkQuestion.question))
        .filter(Homework.id == homework_id)
        .first()
    )
    hq_map = {hq.number: hq for hq in (hw.questions if hw else [])}
    details = []
    max_score = 0.0
    for ans in sorted(sub.answers, key=lambda a: a.question_no):
        hq = hq_map.get(ans.question_no)
        q = hq.question if hq else None
        item_score = float(hq.score if hq else 0)
        max_score += item_score
        details.append({
            "questionNo": ans.question_no,
            "questionId": str(ans.question_id),
            "type": q.type if q else "",
            "stem": q.content if q else "",
            "answer": ans.answer_text,
            "score": ans.score,
            "maxScore": item_score,
            "isCorrect": ans.is_correct,
            "feedback": ans.feedback,
            "status": ans.status,
        })
    return {
        "homeworkId": str(homework_id),
        "name": hw.name if hw else "",
        "totalScore": sub.total_score,
        "maxScore": max_score,
        "status": sub.status,
        "submittedAt": sub.submitted_at.isoformat() if sub.submitted_at else None,
        "details": details,
    }


@router.get("/wrong-book")
def wrong_book(user: User = Depends(require_student), db: Session = Depends(get_db)):
    items = (
        db.query(WrongBookItem)
        .filter(WrongBookItem.student_id == user.id)
        .order_by(WrongBookItem.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(i.id),
                "questionId": str(i.question_id),
                "homeworkId": str(i.homework_id) if i.homework_id else None,
                "source": i.source,
            }
            for i in items
        ]
    }


class PracticeSubmitBody(BaseModel):
    practiceSessionId: str
    answers: dict | None = None
    mediaUrls: list[str] | None = None


@router.post("/media/upload")
async def upload_media(
    file: UploadFile = File(...),
    purpose: str = "practice_answer",
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    if not raw:
        raise HTTPException(400, detail={"code": "EMPTY_FILE", "message": "空文件"})
    if len(raw) > 12 * 1024 * 1024:
        raise HTTPException(413, detail={"code": "TOO_LARGE", "message": "图片过大(>12MB)"})
    ext = ext_for_mime(file.content_type)
    url = save_bytes(raw, f"submissions/{user.id}", ext)
    asset = MediaAsset(
        owner_id=user.id,
        purpose=purpose,
        file_path=url,
        url=url,
        mime_type=file.content_type,
        size_bytes=len(raw),
    )
    db.add(asset)
    db.commit()
    return {"url": url, "mediaUrl": url, "mime": file.content_type, "size": len(raw)}


@router.get("/classroom/session")
def classroom_session(user: User = Depends(require_student), db: Session = Depends(get_db)):
    class_id = _student_class_id(user, db)
    if not class_id:
        return {"active": False}
    sess = (
        db.query(ClassSession)
        .filter(ClassSession.class_id == class_id, ClassSession.status == "active")
        .order_by(ClassSession.started_at.desc())
        .first()
    )
    if not sess:
        return {"active": False}
    return {
        "active": True,
        "sessionId": str(sess.id),
        "coursewareId": str(sess.current_courseware_id) if sess.current_courseware_id else None,
        "currentPage": sess.current_page,
    }


@router.post("/classroom/practice/submit")
async def submit_practice(body: PracticeSubmitBody, user: User = Depends(require_student), db: Session = Depends(get_db)):
    ps_id = uuid.UUID(body.practiceSessionId)
    practice = db.query(PracticeSession).filter(PracticeSession.id == ps_id).first()
    if not practice:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "练习不存在"})
    sub = (
        db.query(PracticeSubmission)
        .filter(PracticeSubmission.practice_session_id == ps_id, PracticeSubmission.student_id == user.id)
        .first()
    )
    if not sub:
        sub = PracticeSubmission(practice_session_id=ps_id, student_id=user.id)
        db.add(sub)
    sub.answers_json = body.answers or {}
    sub.media_urls = body.mediaUrls or []
    sub.status = "grading"
    db.flush()

    # AI 批阅（识别手写图片 + 文字作答）
    result = grade_practice_submission(practice, sub)
    db.commit()
    db.refresh(sub)

    # 通知白板端：该学生作答已批阅，可实时展示
    try:
        await ws_manager.broadcast(str(practice.class_session_id), {
            "type": "practice_submission_graded",
            "practiceSessionId": str(practice.id),
            "studentId": str(user.id),
            "studentName": user.name,
            "score": sub.score,
            "isCorrect": sub.is_correct,
            "errorTags": sub.error_tags or [],
        })
    except Exception:
        pass

    return {
        "ok": True,
        "submissionId": str(sub.id),
        "score": sub.score,
        "maxScore": result.max_score,
        "isCorrect": sub.is_correct,
        "errorTags": sub.error_tags or [],
        "feedback": sub.ai_feedback,
        "grader": result.grader,
    }
