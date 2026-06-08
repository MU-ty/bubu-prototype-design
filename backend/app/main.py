from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, engine
from app.routers import auth, health, homeworks, questions, student, submissions, users
from app.routers import coursewares, whiteboard, class_sessions
from app.ws.routes import router as ws_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    try:
        from app.db_migrate import run_additive_migrations

        run_additive_migrations()
    except Exception as exc:  # pragma: no cover - dev convenience
        print(f"[startup] additive migration skipped: {exc!r}")
    storage = Path(settings.storage_dir)
    storage.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(title="Bubu API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(questions.router, prefix="/api/v1")
app.include_router(homeworks.router, prefix="/api/v1")
app.include_router(submissions.router, prefix="/api/v1")
app.include_router(student.router, prefix="/api/v1")
app.include_router(coursewares.router, prefix="/api/v1")
app.include_router(whiteboard.router, prefix="/api")
app.include_router(class_sessions.router, prefix="/api/v1")
app.include_router(ws_router)

storage_path = Path(settings.storage_dir)
if storage_path.exists():
    app.mount("/storage", StaticFiles(directory=str(storage_path)), name="storage")
