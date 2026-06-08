"""Pluggable AI grading service.

Both classroom practice (随堂练) and homework use this. The grader inspects a
question plus the student's answer (text and/or handwriting images) and returns
a verdict, score, error-cause tags and short feedback.

- GeminiGrader: real grading via gemini-3.5-flash (image understanding + high
  thinking level), structured JSON output.
- MockGrader: deterministic fallback used when no GEMINI_API_KEY is configured,
  so the full push -> submit -> grade -> review flow always runs locally.
"""
from __future__ import annotations

import base64
import hashlib
import json
import logging
from dataclasses import dataclass, field

import httpx

from app.config import settings

logger = logging.getLogger("bubu.grading")

# Default math error-cause taxonomy (人教版五上·小数除法 focus). The grader is
# asked to prefer these labels so 错因 aggregation stays consistent, but may add
# its own when none fit.
DEFAULT_ERROR_TAGS = [
    "小数点处理错误",
    "竖式对位错误",
    "试商错误",
    "余数处理错误",
    "计算粗心",
    "漏写单位或答语",
    "概念理解错误",
    "审题不完整",
]


@dataclass
class GradeQuestion:
    text: str
    qtype: str = ""
    options: list | None = None
    answer: str | None = None
    knowledge_point: str | None = None
    max_score: float = 10.0
    subject: str = "数学"


@dataclass
class GradeInput:
    question: GradeQuestion
    student_answer_text: str | None = None
    images: list[bytes] = field(default_factory=list)
    image_mimes: list[str] = field(default_factory=list)
    allowed_error_tags: list[str] | None = None


@dataclass
class GradeResult:
    is_correct: bool | None
    score: float
    max_score: float
    error_tags: list[str]
    feedback: str
    confidence: float
    grader: str

    def to_dict(self) -> dict:
        return {
            "isCorrect": self.is_correct,
            "score": self.score,
            "maxScore": self.max_score,
            "errorTags": self.error_tags,
            "feedback": self.feedback,
            "confidence": self.confidence,
            "grader": self.grader,
        }


def _build_prompt(item: GradeInput) -> str:
    q = item.question
    tags = item.allowed_error_tags or DEFAULT_ERROR_TAGS
    lines = [
        "你是一名严谨的小学数学老师，正在批改学生的作答。",
        f"学科：{q.subject}",
        f"题型：{q.qtype or '未知'}",
        f"题目：{q.text}",
    ]
    if q.options:
        lines.append(f"选项：{q.options}")
    if q.answer:
        lines.append(f"参考答案（仅供你判断，可能为空）：{q.answer}")
    if q.knowledge_point:
        lines.append(f"知识点：{q.knowledge_point}")
    lines.append(f"本题满分：{q.max_score} 分")
    if item.student_answer_text:
        lines.append(f"学生文字作答：{item.student_answer_text}")
    if item.images:
        lines.append("学生的手写作答见随附图片，请仔细识别图中的竖式、过程与最终答案。")
    lines.append(
        "请判断对错并打分（0 到满分之间，可给部分分）。"
        "若有错误，请从下面的错因标签中选择最贴切的一个或多个；没有合适的可自拟简短标签："
    )
    lines.append("、".join(tags))
    lines.append(
        "只输出 JSON，字段："
        '{"is_correct": true/false, "score": 数字, '
        '"error_tags": [字符串], "feedback": "给学生的简短中文点评(<=40字)", '
        '"confidence": 0到1之间的数字}。'
    )
    return "\n".join(lines)


class MockGrader:
    name = "mock"

    def grade(self, item: GradeInput) -> GradeResult:
        q = item.question
        max_score = float(q.max_score or 10)
        # Deterministic pseudo-result so the same submission grades consistently.
        basis = (item.student_answer_text or "") + str(len(item.images))
        digest = hashlib.md5(basis.encode("utf-8")).hexdigest()
        bucket = int(digest[:2], 16)  # 0..255
        is_correct = bucket % 4 != 0  # ~75% correct
        if is_correct:
            return GradeResult(
                is_correct=True,
                score=max_score,
                max_score=max_score,
                error_tags=[],
                feedback="解题过程完整，答案正确。",
                confidence=0.92,
                grader=self.name,
            )
        tags = DEFAULT_ERROR_TAGS
        tag = tags[bucket % len(tags)]
        partial = round(max_score * 0.4, 1)
        return GradeResult(
            is_correct=False,
            score=partial,
            max_score=max_score,
            error_tags=[tag],
            feedback=f"注意：{tag}。请检查关键步骤。",
            confidence=0.88,
            grader=self.name,
        )


class GeminiGrader:
    name = "gemini"

    def __init__(self) -> None:
        self.base = settings.gemini_base_url.rstrip("/")
        self.model = settings.gemini_model
        self.key = settings.gemini_api_key
        self.thinking_level = settings.gemini_thinking_level
        self.media_resolution = settings.gemini_media_resolution

    def _request_body(self, item: GradeInput, *, minimal: bool = False) -> dict:
        parts: list[dict] = [{"text": _build_prompt(item)}]
        for raw, mime in zip(item.images, item.image_mimes or ["image/png"] * len(item.images)):
            parts.append(
                {
                    "inline_data": {
                        "mime_type": mime or "image/png",
                        "data": base64.b64encode(raw).decode("ascii"),
                    }
                }
            )
        gen_config: dict = {"responseMimeType": "application/json"}
        if not minimal:
            gen_config["thinkingConfig"] = {"thinkingLevel": self.thinking_level}
            if self.media_resolution:
                gen_config["mediaResolution"] = self.media_resolution
        return {"contents": [{"role": "user", "parts": parts}], "generationConfig": gen_config}

    def grade(self, item: GradeInput) -> GradeResult:
        url = f"{self.base}/models/{self.model}:generateContent"
        headers = {"x-goog-api-key": self.key, "Content-Type": "application/json"}
        max_score = float(item.question.max_score or 10)
        try:
            with httpx.Client(timeout=60.0) as client:
                resp = client.post(url, headers=headers, json=self._request_body(item))
                if resp.status_code == 400:
                    # Retry once with a minimal generationConfig (drops optional knobs).
                    logger.warning("Gemini 400, retrying minimal: %s", resp.text[:300])
                    resp = client.post(url, headers=headers, json=self._request_body(item, minimal=True))
                resp.raise_for_status()
                data = resp.json()
            text = self._extract_text(data)
            parsed = self._parse_json(text)
            return self._to_result(parsed, max_score)
        except Exception as exc:  # noqa: BLE001 - resilient grading
            logger.exception("Gemini grading failed: %r", exc)
            return GradeResult(
                is_correct=None,
                score=0.0,
                max_score=max_score,
                error_tags=[],
                feedback=f"AI 批阅暂不可用，已转人工复核（{type(exc).__name__}）。",
                confidence=0.0,
                grader="gemini_error",
            )

    @staticmethod
    def _extract_text(data: dict) -> str:
        candidates = data.get("candidates") or []
        if not candidates:
            raise ValueError("no candidates in Gemini response")
        parts = (candidates[0].get("content") or {}).get("parts") or []
        texts = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
        joined = "".join(texts).strip()
        if not joined:
            raise ValueError("empty text in Gemini response")
        return joined

    @staticmethod
    def _parse_json(text: str) -> dict:
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            if cleaned.lower().startswith("json"):
                cleaned = cleaned[4:]
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1:
            cleaned = cleaned[start : end + 1]
        return json.loads(cleaned)

    @staticmethod
    def _to_result(parsed: dict, max_score: float) -> GradeResult:
        is_correct = parsed.get("is_correct")
        if isinstance(is_correct, str):
            is_correct = is_correct.strip().lower() in ("true", "对", "正确", "yes")
        raw_score = parsed.get("score")
        try:
            score = float(raw_score)
        except (TypeError, ValueError):
            score = max_score if is_correct else 0.0
        score = max(0.0, min(score, max_score))
        tags = parsed.get("error_tags") or []
        if isinstance(tags, str):
            tags = [tags]
        tags = [str(t).strip() for t in tags if str(t).strip()]
        confidence = parsed.get("confidence")
        try:
            confidence = float(confidence)
        except (TypeError, ValueError):
            confidence = 0.75
        return GradeResult(
            is_correct=bool(is_correct) if is_correct is not None else None,
            score=score,
            max_score=max_score,
            error_tags=tags,
            feedback=str(parsed.get("feedback") or "").strip(),
            confidence=max(0.0, min(confidence, 1.0)),
            grader="gemini",
        )


def get_grader():
    return GeminiGrader() if settings.ai_grading_enabled else MockGrader()
