# Bubu Backend

FastAPI + PostgreSQL backend for teacher/student/whiteboard apps.

## Quick start

```powershell
cd backend
copy .env.example .env
docker compose up -d
pip install -r requirements.txt
python -m app.seed
python -m app.seed_questions   # 单独填充/更新题库（可重复执行）
uvicorn app.main:app --host 127.0.0.1 --port 3000 --reload
```

Demo accounts after seed:
- Teachers: `wangsy` / `bubu123`, `liwq` / `bubu123`
- Students: `stu001` / `bubu123` (五3班), `stu002` / `bubu123`, `stu003` / `bubu123`
