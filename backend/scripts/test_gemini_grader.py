"""Smoke test for the AI grader against the live Gemini API.

Run (from backend dir):  python scripts/test_gemini_grader.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import settings  # noqa: E402
from app.services.grading import GradeInput, GradeQuestion, get_grader  # noqa: E402


def main() -> int:
    grader = get_grader()
    print(f"[test] grader = {grader.name} | ai_enabled = {settings.ai_grading_enabled} | model = {settings.gemini_model}")

    q = GradeQuestion(
        text="计算 3.6 ÷ 0.4 = ?",
        qtype="计算题",
        knowledge_point="小数除法",
        max_score=10,
        subject="数学",
    )

    print("\n[test] case 1: 正确作答 '9'")
    r1 = grader.grade(GradeInput(question=q, student_answer_text="3.6 ÷ 0.4 = 36 ÷ 4 = 9"))
    print("  ", r1.to_dict())

    print("\n[test] case 2: 错误作答 '0.9'（小数点处理错误）")
    r2 = grader.grade(GradeInput(question=q, student_answer_text="3.6 ÷ 0.4 = 0.9"))
    print("  ", r2.to_dict())

    ok = (r1.is_correct is True) and (r2.is_correct is False)
    print(f"\n[test] result: {'PASS' if ok else 'CHECK'} (case1 correct={r1.is_correct}, case2 correct={r2.is_correct})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
