import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import Homework, HomeworkSubmission, SubmissionAnswer, User
from app.security import require_teacher
from app.services.homework_grading import auto_grade_submission

router = APIRouter(prefix="/submissions", tags=["submissions"])


class GradeBody(BaseModel):
    score: float
    feedback: str | None = None


@router.get("/{submission_id}/review")
def get_review(
    submission_id: uuid.UUID,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    questionNo: int = Query(1),
):
    sub = (
        db.query(HomeworkSubmission)
        .options(joinedload(HomeworkSubmission.homework), joinedload(HomeworkSubmission.student))
        .filter(HomeworkSubmission.id == submission_id)
        .first()
    )
    if not sub or sub.homework.teacher_id != user.id:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "提交不存在"})
    hq = next((q for q in sub.homework.questions if q.number == questionNo), None)
    ans = next((a for a in sub.answers if a.question_no == questionNo), None)
    return {
        "submissionId": str(sub.id),
        "studentName": sub.student.name if sub.student else "",
        "questionNo": questionNo,
        "question": {
            "content": hq.question.content if hq else "",
            "type": hq.question.type if hq else "",
            "score": hq.score if hq else 0,
        },
        "answer": ans.answer_text if ans else "",
        "score": ans.score if ans else None,
        "feedback": ans.feedback if ans else None,
        "status": ans.status if ans else "pending",
    }


@router.post("/{submission_id}/grade")
def grade_submission(
    submission_id: uuid.UUID,
    body: GradeBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    questionNo: int = Query(1),
):
    sub = (
        db.query(HomeworkSubmission)
        .options(joinedload(HomeworkSubmission.homework), joinedload(HomeworkSubmission.answers))
        .filter(HomeworkSubmission.id == submission_id)
        .first()
    )
    if not sub or sub.homework.teacher_id != user.id:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "提交不存在"})
    ans = next((a for a in sub.answers if a.question_no == questionNo), None)
    if not ans:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "作答不存在"})
    ans.score = body.score
    ans.feedback = body.feedback
    ans.status = "reviewed"
    ans.is_correct = body.score >= (ans.question.score if hasattr(ans, "question") else body.score)

    pending = [a for a in sub.answers if a.status == "pending"]
    sub.total_score = sum(a.score or 0 for a in sub.answers)
    if not pending:
        sub.status = "reviewed"
    else:
        sub.status = "needs_review"
    db.commit()
    return {"ok": True, "totalScore": sub.total_score, "status": sub.status}
