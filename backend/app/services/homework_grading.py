import re
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.services.ai_grading import grade_homework_answer
from app.services.grading import get_grader

from app.models.entities import (
    Homework,
    HomeworkQuestion,
    HomeworkSubmission,
    Question,
    SubmissionAnswer,
    WrongBookItem,
)


def normalize_text(value: str | None) -> str:
    if not value:
        return ""
    return re.sub(r"\s+", "", str(value).strip().lower())


def grade_answer(question: Question, answer_text: str | None) -> tuple[bool | None, float, str]:
    """Returns (is_correct, score, status). None is_correct => needs manual review."""
    max_score = float(question.score or 0)
    qtype = question.type or ""
    expected = question.answer or ""

    if qtype in ("选择题",):
        ok = normalize_text(answer_text) in {normalize_text(expected), normalize_text(expected[:1])}
        return ok, max_score if ok else 0, "auto_graded"

    if qtype in ("判断题",):
        mapping = {"对": "对", "错": "错", "true": "对", "false": "错", "√": "对", "×": "错"}
        got = mapping.get(normalize_text(answer_text), normalize_text(answer_text))
        exp = mapping.get(normalize_text(expected), normalize_text(expected))
        ok = got == exp
        return ok, max_score if ok else 0, "auto_graded"

    if qtype in ("填空题",):
        ok = normalize_text(answer_text) == normalize_text(expected)
        return ok, max_score if ok else 0, "auto_graded"

    # 计算题 / 解答题 / 应用题 => manual
    return None, 0, "pending"


def _is_objective(qtype: str | None) -> bool:
    return (qtype or "") in ("选择题", "判断题", "填空题")


def auto_grade_submission(db: Session, submission: HomeworkSubmission) -> HomeworkSubmission:
    """Grade a homework submission: objective by rule, subjective by AI (no answer)."""
    hw = submission.homework
    answers = {a.question_no: a for a in submission.answers}
    total = 0.0
    grader = None

    for hq in hw.questions:
        ans = answers.get(hq.number)
        if not ans:
            continue
        q = hq.question
        max_score = float(hq.score if hq.score is not None else (q.score if q and q.score else 0) or 0)

        if _is_objective(q.type if q else ""):
            is_correct, _score, _status = grade_answer(q, ans.answer_text)
            ans.is_correct = is_correct
            ans.score = max_score if is_correct else 0.0
            ans.status = "auto_graded"
            ans.feedback = None if is_correct else "答案与标准答案不一致"
            ans.graded_at = datetime.now(timezone.utc)
        else:
            if grader is None:
                grader = get_grader()
            grade_homework_answer(q, ans, max_score, grader=grader)

        total += float(ans.score or 0)

        if ans.is_correct is False and hq.question_id:
            exists = (
                db.query(WrongBookItem)
                .filter(
                    WrongBookItem.student_id == submission.student_id,
                    WrongBookItem.question_id == hq.question_id,
                    WrongBookItem.homework_id == hw.id,
                )
                .first()
            )
            if not exists:
                db.add(
                    WrongBookItem(
                        student_id=submission.student_id,
                        question_id=hq.question_id,
                        homework_id=hw.id,
                        source="homework",
                    )
                )

    submission.total_score = total
    submission.status = "reviewed"
    submission.reviewed_at = datetime.now(timezone.utc)
    return submission


def auto_grade_homework(db: Session, homework_id: uuid.UUID) -> int:
    subs = (
        db.query(HomeworkSubmission)
        .filter(HomeworkSubmission.homework_id == homework_id, HomeworkSubmission.status == "submitted")
        .all()
    )
    count = 0
    for sub in subs:
        auto_grade_submission(db, sub)
        count += 1
    hw = db.query(Homework).filter(Homework.id == homework_id).first()
    if hw:
        pending = (
            db.query(HomeworkSubmission)
            .filter(
                HomeworkSubmission.homework_id == homework_id,
                HomeworkSubmission.status.in_(["submitted", "needs_review"]),
            )
            .count()
        )
        reviewed = (
            db.query(HomeworkSubmission)
            .filter(HomeworkSubmission.homework_id == homework_id, HomeworkSubmission.status == "reviewed")
            .count()
        )
        submitted = (
            db.query(HomeworkSubmission)
            .filter(HomeworkSubmission.homework_id == homework_id, HomeworkSubmission.submitted_at.isnot(None))
            .count()
        )
        if submitted and reviewed >= submitted and pending == 0:
            hw.status = "review_pending"
    return count
