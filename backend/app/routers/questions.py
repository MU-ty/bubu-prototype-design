import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import Question
from app.security import require_teacher

router = APIRouter(prefix="/questions", tags=["questions"])


def _q_dict(q: Question) -> dict:
    return {
        "id": str(q.id),
        "legacyId": q.legacy_id,
        "type": q.type,
        "difficulty": q.difficulty,
        "content": q.content,
        "lines": q.lines or [],
        "options": q.options or [],
        "answer": q.answer,
        "score": q.score,
        "knowledgePoint": q.knowledge_point,
        "chapterId": q.chapter_id,
        "source": q.source,
        "meta": q.meta or {},
    }


@router.get("")
def list_questions(
    user=Depends(require_teacher),
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    pageSize: int = Query(20, ge=1, le=100),
    keyword: str | None = None,
    type: str | None = None,
    chapterId: str | None = None,
    knowledgePoint: str | None = None,
):
    q = db.query(Question)
    if keyword:
        q = q.filter(Question.content.ilike(f"%{keyword}%"))
    if type:
        q = q.filter(Question.type == type)
    if chapterId:
        q = q.filter(Question.chapter_id == chapterId)
    if knowledgePoint:
        q = q.filter(Question.knowledge_point.ilike(f"%{knowledgePoint}%"))
    total = q.count()
    rows = q.order_by(Question.created_at.desc()).offset((page - 1) * pageSize).limit(pageSize).all()
    return {"items": [_q_dict(r) for r in rows], "total": total, "page": page, "pageSize": pageSize}


@router.get("/{question_id}")
def get_question(question_id: uuid.UUID, user=Depends(require_teacher), db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "题目不存在"})
    return _q_dict(q)
