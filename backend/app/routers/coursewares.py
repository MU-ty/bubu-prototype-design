import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.entities import Courseware, CoursewarePage, TeacherClassSubject, User
from app.security import require_teacher

router = APIRouter(prefix="/coursewares", tags=["coursewares"])


class SaveCoursewareBody(BaseModel):
    title: str
    subject: str | None = None
    grade: str | None = None
    textbook: str | None = None
    lesson: str | None = None
    classId: str | None = None
    pages: list[dict]
    hasInteraction: bool = False


def _item(c: Courseware) -> dict:
    return {
        "id": str(c.id),
        "title": c.title,
        "subject": c.subject or "",
        "grade": c.grade or "",
        "className": "",
        "textbook": c.textbook or "",
        "lesson": c.lesson or "",
        "pageCount": c.page_count,
        "updatedAt": c.updated_at.isoformat() if c.updated_at else "",
        "hasInteraction": c.has_interaction,
        "syncStatus": c.sync_status,
    }


@router.get("")
def list_coursewares(
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    pageSize: int = Query(20, ge=1, le=100),
    keyword: str | None = None,
):
    q = db.query(Courseware).filter(Courseware.teacher_id == user.id)
    if keyword:
        q = q.filter(Courseware.title.ilike(f"%{keyword}%"))
    total = q.count()
    rows = q.order_by(Courseware.updated_at.desc()).offset((page - 1) * pageSize).limit(pageSize).all()
    return {"items": [_item(c) for c in rows], "total": total, "page": page, "pageSize": pageSize}


@router.post("")
def save_courseware(body: SaveCoursewareBody, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    class_id = uuid.UUID(body.classId) if body.classId else None
    cw = Courseware(
        teacher_id=user.id,
        class_id=class_id,
        title=body.title,
        subject=body.subject,
        grade=body.grade,
        textbook=body.textbook,
        lesson=body.lesson,
        page_count=len(body.pages),
        deck_json={"pages": body.pages},
        has_interaction=body.hasInteraction,
        sync_status="synced",
    )
    db.add(cw)
    db.flush()
    for idx, page in enumerate(body.pages, start=1):
        db.add(
            CoursewarePage(
                courseware_id=cw.id,
                page_no=idx,
                title=page.get("title"),
                elements_json=page.get("elements"),
                interaction_json=page.get("interaction"),
            )
        )
    db.commit()
    db.refresh(cw)
    return _item(cw)


@router.get("/{courseware_id}")
def get_courseware(courseware_id: uuid.UUID, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    cw = db.query(Courseware).filter(Courseware.id == courseware_id, Courseware.teacher_id == user.id).first()
    if not cw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "课件不存在"})
    pages = []
    for p in sorted(cw.pages, key=lambda x: x.page_no):
        pages.append({
            "pageNo": p.page_no,
            "title": p.title,
            "elements": p.elements_json or [],
            "interaction": p.interaction_json,
        })
    return {**_item(cw), "pages": pages, "deck": cw.deck_json}


@router.patch("/{courseware_id}")
def update_courseware(
    courseware_id: uuid.UUID,
    body: SaveCoursewareBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    cw = db.query(Courseware).filter(Courseware.id == courseware_id, Courseware.teacher_id == user.id).first()
    if not cw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "课件不存在"})
    cw.title = body.title
    cw.subject = body.subject
    cw.grade = body.grade
    cw.textbook = body.textbook
    cw.lesson = body.lesson
    if body.classId:
        cw.class_id = uuid.UUID(body.classId)
    cw.page_count = len(body.pages)
    cw.deck_json = {"pages": body.pages}
    cw.has_interaction = body.hasInteraction
    cw.sync_status = "synced"
    cw.updated_at = datetime.now(timezone.utc)
    db.query(CoursewarePage).filter(CoursewarePage.courseware_id == cw.id).delete()
    for idx, page in enumerate(body.pages, start=1):
        db.add(
            CoursewarePage(
                courseware_id=cw.id,
                page_no=idx,
                title=page.get("title"),
                elements_json=page.get("elements"),
                interaction_json=page.get("interaction"),
            )
        )
    db.commit()
    return _item(cw)


@router.post("/import/upload")
async def import_upload(
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
    file: UploadFile = File(...),
    title: str = Query("导入课件"),
    classId: str | None = Query(None),
):
    storage = Path(settings.storage_dir) / "imports"
    storage.mkdir(parents=True, exist_ok=True)
    task_id = str(uuid.uuid4())
    dest = storage / f"{task_id}_{file.filename}"
    content = await file.read()
    dest.write_bytes(content)

    class_id = uuid.UUID(classId) if classId else None
    if not class_id:
        link = db.query(TeacherClassSubject).filter(TeacherClassSubject.teacher_id == user.id).first()
        class_id = link.class_id if link else None

    cw = Courseware(
        teacher_id=user.id,
        class_id=class_id,
        title=title,
        page_count=1,
        deck_json={"sourceFile": str(dest.name), "pages": [{"title": title, "elements": []}]},
        sync_status="synced",
    )
    db.add(cw)
    db.flush()
    db.add(CoursewarePage(courseware_id=cw.id, page_no=1, title=title, elements_json=[]))
    db.commit()
    return {
        "taskId": task_id,
        "coursewareId": str(cw.id),
        "status": "done",
        "pageCount": 1,
    }
