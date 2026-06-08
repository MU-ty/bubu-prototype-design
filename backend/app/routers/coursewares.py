import base64
import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.entities import (
    Courseware,
    CoursewareDistribution,
    CoursewarePage,
    StudentEnrollment,
    TeacherClassSubject,
    User,
)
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


IMAGE_EXT_BY_MIME = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/gif": "gif",
}


def _decode_data_url(value: str) -> tuple[bytes, str]:
    match = re.match(r"data:(?P<mime>[^;]+);base64,(?P<data>.+)", value, re.DOTALL)
    if match:
        return base64.b64decode(match.group("data")), match.group("mime")
    return base64.b64decode(value), "image/png"


def _looks_like_image_data(value) -> bool:
    return isinstance(value, str) and (
        value.startswith("data:image") or value.startswith(("iVBOR", "/9j/", "R0lGOD", "UklGR"))
    )


def _store_page_image(courseware_id, page_no: int, value: str) -> str:
    raw, mime = _decode_data_url(value)
    ext = IMAGE_EXT_BY_MIME.get(mime, "png")
    folder = Path(settings.storage_dir) / "coursewares" / str(courseware_id)
    folder.mkdir(parents=True, exist_ok=True)
    fname = f"page-{page_no}.{ext}"
    (folder / fname).write_bytes(raw)
    return f"/storage/coursewares/{courseware_id}/{fname}"


def _persist_pages(courseware_id, pages: list[dict]) -> list[dict]:
    """Store inline page images to disk; return cleaned page dicts (no base64)."""
    cleaned: list[dict] = []
    for idx, page in enumerate(pages, start=1):
        image_url = page.get("imageUrl") if not _looks_like_image_data(page.get("imageUrl")) else None
        candidate = page.get("imageDataUrl")
        if not _looks_like_image_data(candidate) and _looks_like_image_data(page.get("imageUrl")):
            candidate = page.get("imageUrl")
        if _looks_like_image_data(candidate):
            try:
                image_url = _store_page_image(courseware_id, idx, candidate)
            except Exception:
                pass
        cleaned.append({
            "pageNo": idx,
            "title": page.get("title"),
            "imageUrl": image_url,
            "width": page.get("width"),
            "height": page.get("height"),
            "elements": page.get("elements") or [],
            "interaction": page.get("interaction"),
        })
    return cleaned


def _pages_out(cw: Courseware) -> list[dict]:
    rows = sorted(cw.pages, key=lambda x: x.page_no)
    if rows:
        return [{
            "pageNo": p.page_no,
            "title": p.title,
            "imageUrl": p.image_url,
            "width": p.width,
            "height": p.height,
            "elements": p.elements_json or [],
            "interaction": p.interaction_json,
        } for p in rows]
    return (cw.deck_json or {}).get("pages", []) if cw.deck_json else []


def _item(c: Courseware) -> dict:
    pages = sorted(c.pages, key=lambda x: x.page_no) if c.pages else []
    thumb = next((p.image_url for p in pages if p.image_url), None)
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
        "thumbnailUrl": thumb,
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
        sync_status="synced",
    )
    db.add(cw)
    db.flush()
    cleaned = _persist_pages(cw.id, body.pages)
    cw.deck_json = {"pages": cleaned}
    cw.has_interaction = body.hasInteraction or any(p.get("interaction") for p in cleaned)
    for p in cleaned:
        db.add(
            CoursewarePage(
                courseware_id=cw.id,
                page_no=p["pageNo"],
                title=p["title"],
                image_url=p["imageUrl"],
                width=p["width"],
                height=p["height"],
                elements_json=p["elements"],
                interaction_json=p["interaction"],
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
    return {**_item(cw), "pages": _pages_out(cw), "deck": cw.deck_json}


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
    cw.sync_status = "synced"
    cw.updated_at = datetime.now(timezone.utc)
    db.query(CoursewarePage).filter(CoursewarePage.courseware_id == cw.id).delete()
    cleaned = _persist_pages(cw.id, body.pages)
    cw.deck_json = {"pages": cleaned}
    cw.has_interaction = body.hasInteraction or any(p.get("interaction") for p in cleaned)
    for p in cleaned:
        db.add(
            CoursewarePage(
                courseware_id=cw.id,
                page_no=p["pageNo"],
                title=p["title"],
                image_url=p["imageUrl"],
                width=p["width"],
                height=p["height"],
                elements_json=p["elements"],
                interaction_json=p["interaction"],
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


class DistributeBody(BaseModel):
    classId: str | None = None
    studentIds: list[str] | None = None
    source: str = "teacher_app"


@router.post("/{courseware_id}/distribute")
def distribute_courseware(
    courseware_id: uuid.UUID,
    body: DistributeBody,
    user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    cw = db.query(Courseware).filter(Courseware.id == courseware_id, Courseware.teacher_id == user.id).first()
    if not cw:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "课件不存在"})
    target_count = 0
    class_id = uuid.UUID(body.classId) if body.classId else cw.class_id
    if body.studentIds:
        for sid in body.studentIds:
            db.add(
                CoursewareDistribution(
                    courseware_id=cw.id,
                    student_id=uuid.UUID(sid),
                    distributed_by=user.id,
                    source=body.source,
                )
            )
            target_count += 1
    elif class_id:
        db.add(
            CoursewareDistribution(
                courseware_id=cw.id,
                class_id=class_id,
                distributed_by=user.id,
                source=body.source,
            )
        )
        target_count = db.query(StudentEnrollment).filter(StudentEnrollment.class_id == class_id).count()
    else:
        raise HTTPException(400, detail={"code": "NO_TARGET", "message": "请指定班级或学生"})
    db.commit()
    return {"distributed": True, "coursewareId": str(cw.id), "targetCount": target_count}
