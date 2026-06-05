import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import ClassRoom, School, StudentEnrollment, TeacherClassSubject, User
from app.schemas.common import AuthResponse, LoginBody, RegisterBody
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_dict(user: User, db: Session) -> dict:
    data = {
        "id": str(user.id),
        "account": user.account,
        "name": user.name,
        "role": user.role,
        "school": user.school.name if user.school else None,
    }
    if user.role == "student":
        enrollment = db.query(StudentEnrollment).filter(StudentEnrollment.student_id == user.id).first()
        if enrollment and enrollment.class_:
            data["classId"] = str(enrollment.class_id)
            data["className"] = enrollment.class_.name
    return data


@router.post("/register", response_model=AuthResponse)
def register(body: RegisterBody, db: Session = Depends(get_db)):
    if db.query(User).filter(User.account == body.account).first():
        raise HTTPException(400, detail={"code": "ACCOUNT_EXISTS", "message": "账号已存在"})

    school = None
    if body.schoolName:
        school = db.query(School).filter(School.name == body.schoolName).first()
        if not school:
            school = School(name=body.schoolName)
            db.add(school)
            db.flush()

    user = User(
        account=body.account,
        password_hash=hash_password(body.password),
        name=body.name,
        role=body.role,
        school_id=school.id if school else None,
    )
    db.add(user)
    db.flush()

    if body.role == "teacher" and school:
        classes = db.query(ClassRoom).filter(ClassRoom.school_id == school.id).limit(3).all()
        for cls in classes:
            db.add(TeacherClassSubject(teacher_id=user.id, class_id=cls.id, subject="数学"))

    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), user.role)
    return AuthResponse(accessToken=token, user=_user_dict(user, db))


@router.post("/login", response_model=AuthResponse)
def login(body: LoginBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.account == body.account).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, detail={"code": "INVALID_CREDENTIALS", "message": "账号或密码错误"})

    expected = "teacher" if body.deviceType == "teacher" else "student"
    if user.role != expected:
        raise HTTPException(403, detail={"code": "ROLE_MISMATCH", "message": f"该账号不是{expected}账号"})

    token = create_access_token(str(user.id), user.role)
    return AuthResponse(accessToken=token, user=_user_dict(user, db))
