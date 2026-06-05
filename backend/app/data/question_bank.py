"""Question bank seed data loaded from questions_seed.json (real stems, not frontend mock)."""

from __future__ import annotations

import json
import re
from pathlib import Path

_DATA_FILE = Path(__file__).with_name("questions_seed.json")

_CHAPTER_RULES: list[tuple[list[str], str]] = [
    (["植树", "锯木", "封闭图形", "间隔", "爬楼梯", "排队"], "c7"),
    (["平行四边形", "三角形", "梯形", "组合图形", "添补", "分割法", "面积", "等底等高"], "c6"),
    (["方程", "字母", "等量", "解方程", "代入求值", "运算顺序"], "c5"),
    (["可能性", "转盘", "一定", "不可能", "公平游戏"], "c4"),
    (["数对", "位置", "列", "行"], "c2"),
    (["循环小数", "循环节", "计算器"], "c3-4"),
    (["商的近似", "四舍五入", "保留"], "c3-3"),
    (["商不变", "除数是小数", "小数除", "进一", "去尾", "归一", "速度", "流程图"], "c3-2"),
    (["小数乘法", "积的", "因数大小", "简便", "单价"], "c1"),
    (["小数除", "竖式", "除数是整数", "口算"], "c3"),
]

_CHOICE_ANSWERS = {
    "g5-q009": "B",
    "g5-q016": "A",
    "g5-q058": "A",
    "g5-q059": "A",
    "g5-q060": "A",
}

_FILL_ANSWERS = {
    "g5-q004": ">；<",
    "g5-q017": "12；1.2；12；1.2",
    "g5-q018": "x+4=13；3a=7.5",
    "g5-q029": "6",
    "g5-q030": "9",
    "g5-q031": "8",
    "g5-q032": "4",
    "g5-q048": "8",
    "g5-q057": "42",
    "g5-q058": "A",
    "g5-q061": "(8,4)",
    "g5-q062": "第6列第2行",
    "g5-q066": "42",
}


def _infer_chapter(knowledge_point: str) -> str:
    text = knowledge_point or ""
    for keywords, chapter_id in _CHAPTER_RULES:
        if any(keyword in text for keyword in keywords):
            return chapter_id
    return "c8"


def _parse_choice(content: str) -> tuple[str, list[str]]:
    marker = re.search(r"(?<![0-9A-Za-z])([A-D])[\.、．]\s*", content)
    if not marker:
        return content, []
    stem = content[: marker.start()].strip()
    option_part = content[marker.start() :]
    chunks = re.split(r"(?<![0-9A-Za-z])([A-D])[\.、．]\s*", option_part)
    options: list[str] = []
    for index in range(1, len(chunks), 2):
        letter = chunks[index]
        body = chunks[index + 1].strip() if index + 1 < len(chunks) else ""
        options.append(f"{letter}. {body}".strip())
    return stem or content, options


def _enrich(item: dict) -> dict:
    legacy_id = item["legacy_id"]
    content = item.get("content") or ""
    options = list(item.get("options") or [])
    answer = item.get("answer")

    if item.get("type") == "选择题" and not options:
        content, options = _parse_choice(content)

    knowledge_point = item.get("knowledge_point") or ""
    chapter_id = item.get("chapter_id") or _infer_chapter(knowledge_point)

    if not answer:
        answer = _CHOICE_ANSWERS.get(legacy_id) or _FILL_ANSWERS.get(legacy_id)

    meta = dict(item.get("meta") or {})
    return {
        "legacy_id": legacy_id,
        "type": item["type"],
        "difficulty": item.get("difficulty"),
        "content": content,
        "lines": item.get("lines") or [],
        "options": options,
        "answer": answer,
        "score": float(item.get("score") or 0),
        "knowledge_point": knowledge_point,
        "chapter_id": chapter_id,
        "source": item.get("source"),
        "meta": meta,
    }


def load_question_seeds() -> list[dict]:
    raw = json.loads(_DATA_FILE.read_text(encoding="utf-8"))
    return [_enrich(item) for item in raw]


QUESTION_SEEDS = load_question_seeds()
