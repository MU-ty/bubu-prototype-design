"""High-level AI grading helpers built on services.grading.

These bridge DB entities (practice submissions, homework answers) to the
pluggable grader, reading any submitted handwriting images from local storage.
"""
from __future__ import annotations

from datetime import datetime, timezone

from app.services.grading import GradeInput, GradeQuestion, GradeResult, get_grader
from app.services.storage import read_image


def _now():
    return datetime.now(timezone.utc)


def _collect_images(media_urls) -> tuple[list[bytes], list[str]]:
    images: list[bytes] = []
    mimes: list[str] = []
    for url in media_urls or []:
        got = read_image(url)
        if got:
            images.append(got[0])
            mimes.append(got[1])
    return images, mimes


def grade_practice_submission(practice, submission) -> GradeResult:
    """AI-grade one classroom practice submission in place (no reference answer)."""
    questions = practice.questions_json or []
    first = questions[0] if questions else {}
    if not isinstance(first, dict):
        first = {}
    question = GradeQuestion(
        text=first.get("stem") or first.get("text") or "请识别图中的数学作答（竖式/过程/答案）并判断正误。",
        qtype=first.get("type") or "解答题",
        options=first.get("options"),
        answer=first.get("answer"),  # usually None for practice -> pure AI judgement
        knowledge_point=first.get("knowledgePoint"),
        max_score=float(first.get("score") or 10),
        subject=first.get("subject") or "数学",
    )

    answer_text = None
    if isinstance(submission.answers_json, dict):
        answer_text = (
            submission.answers_json.get("text")
            or submission.answers_json.get("answer")
            or submission.answers_json.get("value")
        )

    images, mimes = _collect_images(submission.media_urls)
    item = GradeInput(question=question, student_answer_text=answer_text, images=images, image_mimes=mimes)
    result = get_grader().grade(item)

    submission.score = result.score
    submission.is_correct = result.is_correct
    submission.error_tags = result.error_tags
    submission.ai_feedback = result.feedback
    submission.ai_confidence = result.confidence
    submission.status = "auto_graded"
    submission.review_status = "auto_graded"
    submission.graded_at = _now()
    return result


def grade_homework_answer(question, answer, max_score: float, grader=None) -> GradeResult:
    """AI-grade one subjective homework answer in place (no reference answer)."""
    grader = grader or get_grader()
    images, mimes = _collect_images([answer.media_url] if answer.media_url else [])
    gq = GradeQuestion(
        text=(getattr(question, "content", None) or "") if question else "",
        qtype=(getattr(question, "type", None) or "") if question else "",
        options=getattr(question, "options", None) if question else None,
        answer=None,  # homework AI grading without the reference answer
        max_score=max_score,
    )
    item = GradeInput(question=gq, student_answer_text=answer.answer_text, images=images, image_mimes=mimes)
    result = grader.grade(item)

    answer.is_correct = result.is_correct
    answer.score = result.score
    answer.feedback = result.feedback
    answer.error_tags = result.error_tags
    answer.ai_confidence = result.confidence
    answer.status = "auto_graded"
    answer.graded_at = _now()
    return result
