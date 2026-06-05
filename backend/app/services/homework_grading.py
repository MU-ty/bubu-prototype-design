import re
import uuid

from sqlalchemy.orm import Session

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


def auto_grade_submission(db: Session, submission: HomeworkSubmission) -> HomeworkSubmission:
    hw = submission.homework
    answers = {a.question_no: a for a in submission.answers}
    total = 0.0
    needs_review = False

    for hq in hw.questions:
        ans = answers.get(hq.number)
        if not ans:
            continue
        is_correct, score, status = grade_answer(hq.question, ans.answer_text)
        ans.is_correct = is_correct
        ans.score = score
        ans.status = status
        if status == "pending":
            needs_review = True
        else:
            total += score
            if is_correct is False and hq.question_id:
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
    submission.status = "needs_review" if needs_review else "reviewed"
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
