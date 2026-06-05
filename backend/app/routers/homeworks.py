import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import (
    Homework,
    HomeworkQuestion,
    HomeworkSubmission,
    Question,
    StudentEnrollment,
    SubmissionAnswer,
    TeacherClassSubject,
    User,
)
from app.security import require_teacher
from app.services.homework_grading import auto_grade_homework, auto_grade_submission

router = APIRouter(prefix="/homeworks", tags=["homeworks"])


class CreateHomeworkBody(BaseModel):
    name: str
    description: str | None = None
    classId: str | None = None


class UpdateHomeworkBody(BaseModel):
    name: str | None = None
    description: str | None = None
    deadline: str | None = None
    classId: str | None = None


class SetQuestionsBody(BaseModel):
    questionIds: list[str]


class GradeBody(BaseModel):
    score: float
    feedback: str | None = None


def _owned(db: Session, homework_id: uuid.UUID, teacher_id: uuid.UUID) -> Homework:
    hw = (
        db.query(Homework)
        .options(joinedload(Homework.class_))
        .filter(Homework.id == homework_id, Homework.teacher_id == teacher_id)
        .first()
    )
    if not hw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "作业不存在"})
    return hw


def _hw_list_item(h: Homework, db: Session) -> dict:
    q_count = db.query(HomeworkQuestion).filter(HomeworkQuestion.homework_id == h.id).count()
    reviewed = db.query(HomeworkSubmission).filter(
        HomeworkSubmission.homework_id == h.id, HomeworkSubmission.status == "reviewed"
    ).count()
    submitted = db.query(HomeworkSubmission).filter(
        HomeworkSubmission.homework_id == h.id,
        HomeworkSubmission.submitted_at.isnot(None),
    ).count()
    return {
        "id": str(h.id),
        "name": h.name,
        "className": h.class_.name if h.class_ else "",
        "classId": str(h.class_id),
        "questionCount": q_count,
        "deadline": h.deadline.isoformat() if h.deadline else "",
        "submitCount": submitted,
        "reviewedCount": reviewed,
        "studentCount": h.class_.student_count if h.class_ else 0,
        "status": h.status,
    }


@router.get("")
def list_homeworks(
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    pageSize: int = Query(20, ge=1, le=100),
    status: str | None = None,
    classId: str | None = None,
    keyword: str | None = None,
):
    q = db.query(Homework).options(joinedload(Homework.class_)).filter(Homework.teacher_id == user.id)
    if status:
        q = q.filter(Homework.status == status)
    if classId:
        q = q.filter(Homework.class_id == uuid.UUID(classId))
    if keyword:
        q = q.filter(Homework.name.ilike(f"%{keyword}%"))
    total = q.count()
    rows = q.order_by(Homework.updated_at.desc()).offset((page - 1) * pageSize).limit(pageSize).all()
    return {"items": [_hw_list_item(h, db) for h in rows], "total": total, "page": page, "pageSize": pageSize}


@router.post("")
def create_homework(body: CreateHomeworkBody, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    link_q = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id)
    if body.classId:
        link_q = link_q.filter(TeacherClassSubject.class_id == uuid.UUID(body.classId))
    link = link_q.first()
    if not link:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "未找到任教班级"})
    hw = Homework(
        teacher_id=user.id,
        class_id=link.class_id,
        name=body.name,
        description=body.description,
        status="draft",
    )
    db.add(hw)
    db.commit()
    db.refresh(hw)
    return {"id": str(hw.id), "name": hw.name, "status": hw.status, "nextStep": "select_questions"}


@router.get("/{homework_id}")
def get_homework(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    hw = _owned(db, homework_id, user.id)
    questions = []
    for hq in sorted(hw.questions, key=lambda x: x.number):
        q = hq.question
        questions.append({
            "id": str(q.id),
            "legacyId": q.legacy_id,
            "number": hq.number,
            "type": q.type,
            "content": q.content,
            "lines": q.lines or [],
            "options": q.options or [],
            "score": hq.score,
            "knowledgePoint": q.knowledge_point,
        })
    return {
        "id": str(hw.id),
        "name": hw.name,
        "description": hw.description,
        "status": hw.status,
        "classId": str(hw.class_id),
        "className": hw.class_.name if hw.class_ else "",
        "deadline": hw.deadline.isoformat() if hw.deadline else None,
        "studentCount": hw.class_.student_count if hw.class_ else 0,
        "questions": questions,
    }


@router.patch("/{homework_id}")
def update_homework(
    homework_id: uuid.UUID,
    body: UpdateHomeworkBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    hw = _owned(db, homework_id, user.id)
    if body.name is not None:
        hw.name = body.name
    if body.description is not None:
        hw.description = body.description
    if body.deadline is not None:
        hw.deadline = datetime.fromisoformat(body.deadline.replace("Z", "+00:00"))
    if body.classId is not None:
        link = (
            db.query(TeacherClassSubject)
            .filter(
                TeacherClassSubject.teacher_id == user.id,
                TeacherClassSubject.class_id == uuid.UUID(body.classId),
            )
            .first()
        )
        if not link:
            raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "未找到任教班级"})
        hw.class_id = link.class_id
    db.commit()
    return {"id": str(hw.id), "name": hw.name, "classId": str(hw.class_id)}


def _resolve_question(db: Session, qid: str) -> Question | None:
    try:
        uid = uuid.UUID(qid)
        q = db.query(Question).filter(Question.id == uid).first()
        if q:
            return q
    except ValueError:
        pass
    return db.query(Question).filter(Question.legacy_id == qid).first()


@router.put("/{homework_id}/questions")
def set_questions(
    homework_id: uuid.UUID,
    body: SetQuestionsBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    mode: str = Query("replace"),
):
    hw = _owned(db, homework_id, user.id)
    if mode == "replace":
        db.query(HomeworkQuestion).filter(HomeworkQuestion.homework_id == hw.id).delete()
    start_no = 1
    if mode != "replace":
        last = db.query(HomeworkQuestion).filter(HomeworkQuestion.homework_id == hw.id).order_by(HomeworkQuestion.number.desc()).first()
        start_no = (last.number + 1) if last else 1
    added = 0
    for idx, qid in enumerate(body.questionIds):
        q = _resolve_question(db, qid)
        if not q:
            continue
        db.add(
            HomeworkQuestion(
                homework_id=hw.id,
                question_id=q.id,
                number=start_no + added,
                score=q.score or 0,
            )
        )
        added += 1
    db.commit()
    return {"ok": True, "count": added}


@router.post("/{homework_id}/publish")
def publish_homework(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    hw = _owned(db, homework_id, user.id)
    if not hw.questions:
        raise HTTPException(400, detail={"code": "NO_QUESTIONS", "message": "请先选择题目"})
    hw.status = "published_reviewing"
    hw.published_at = datetime.now(timezone.utc)
    enrollments = db.query(StudentEnrollment).filter(StudentEnrollment.class_id == hw.class_id).all()
    for en in enrollments:
        exists = (
            db.query(HomeworkSubmission)
            .filter(HomeworkSubmission.homework_id == hw.id, HomeworkSubmission.student_id == en.student_id)
            .first()
        )
        if not exists:
            db.add(HomeworkSubmission(homework_id=hw.id, student_id=en.student_id, status="draft"))
    db.commit()
    return {"id": str(hw.id), "status": hw.status}


@router.delete("/{homework_id}")
def delete_homework(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    hw = _owned(db, homework_id, user.id)
    if hw.status != "draft":
        raise HTTPException(400, detail={"code": "NOT_DRAFT", "message": "只能删除草稿"})
    db.delete(hw)
    db.commit()
    return {"ok": True}


@router.get("/{homework_id}/submissions")
def list_submissions(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    hw = _owned(db, homework_id, user.id)
    subs = (
        db.query(HomeworkSubmission)
        .options(joinedload(HomeworkSubmission.student))
        .filter(HomeworkSubmission.homework_id == hw.id)
        .all()
    )
    return [
        {
            "submissionId": str(s.id),
            "studentId": str(s.student_id),
            "studentName": s.student.name if s.student else "",
            "status": s.status,
            "totalScore": s.total_score,
            "submittedAt": s.submitted_at.isoformat() if s.submitted_at else None,
        }
        for s in subs
    ]


@router.post("/{homework_id}/reviews/batch-auto")
def batch_auto_grade(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    _owned(db, homework_id, user.id)
    count = auto_grade_homework(db, homework_id)
    db.commit()
    return {"graded": count}


@router.get("/{homework_id}/error-analysis")
def error_analysis(homework_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    hw = _owned(db, homework_id, user.id)
    subs = db.query(HomeworkSubmission).filter(
        HomeworkSubmission.homework_id == hw.id, HomeworkSubmission.submitted_at.isnot(None)
    ).all()
    by_q = []
    for hq in sorted(hw.questions, key=lambda x: x.number):
        wrong = 0
        total = 0
        for sub in subs:
            ans = next((a for a in sub.answers if a.question_no == hq.number), None)
            if ans:
                total += 1
                if ans.is_correct is False:
                    wrong += 1
        by_q.append({
            "id": str(hq.question_id),
            "no": hq.number,
            "type": hq.question.type,
            "kp": hq.question.knowledge_point,
            "stem": hq.question.content,
            "wrong": wrong,
            "total": total,
            "accuracy": round(((total - wrong) / total) * 100) if total else 0,
        })
    submitted = len([s for s in subs if s.submitted_at])
    return {
        "homeworkId": str(hw.id),
        "name": hw.name,
        "className": hw.class_.name if hw.class_ else "",
        "roster": hw.class_.student_count if hw.class_ else 0,
        "submitted": submitted,
        "correctRate": round(sum(q["accuracy"] for q in by_q) / len(by_q)) if by_q else 0,
        "causes": [],
        "byQuestion": by_q,
        "highRisk": 0,
    }
