"""Local media storage helpers shared by uploads and AI grading.

Files are written under settings.storage_dir and served by the /storage mount.
Stored URLs always look like "/storage/<subdir>/<file>"; resolve_url maps such a
URL back to a safe on-disk path (with traversal protection) so the grader can
read student submission images for Gemini.
"""
from __future__ import annotations

import uuid
from pathlib import Path

from app.config import settings

IMAGE_EXT_BY_MIME = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
}

MIME_BY_EXT = {
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
    "gif": "image/gif",
}

STORAGE_URL_PREFIX = "/storage/"


def save_bytes(raw: bytes, subdir: str, ext: str = "png") -> str:
    folder = Path(settings.storage_dir) / subdir
    folder.mkdir(parents=True, exist_ok=True)
    fname = f"{uuid.uuid4().hex}.{ext}"
    (folder / fname).write_bytes(raw)
    return f"{STORAGE_URL_PREFIX}{subdir}/{fname}"


def ext_for_mime(mime: str | None) -> str:
    return IMAGE_EXT_BY_MIME.get((mime or "").lower(), "png")


def resolve_url(url: str | None) -> Path | None:
    """Map a /storage/... URL to a safe on-disk Path inside storage_dir."""
    if not url or not isinstance(url, str) or not url.startswith(STORAGE_URL_PREFIX):
        return None
    rel = url[len(STORAGE_URL_PREFIX):]
    base = Path(settings.storage_dir).resolve()
    candidate = (base / rel).resolve()
    try:
        candidate.relative_to(base)
    except ValueError:
        return None
    return candidate if candidate.exists() else None


def read_image(url: str | None) -> tuple[bytes, str] | None:
    """Return (bytes, mime) for a stored image URL, or None if unavailable."""
    path = resolve_url(url)
    if not path:
        return None
    ext = path.suffix.lstrip(".").lower()
    mime = MIME_BY_EXT.get(ext, "image/png")
    try:
        return path.read_bytes(), mime
    except OSError:
        return None
