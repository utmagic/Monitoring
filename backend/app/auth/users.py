"""
사용자 인증 및 관리 (SQLite DB 연동)
"""
from typing import Optional
from passlib.context import CryptContext
from ..database.user_db import UserDatabase

# 비밀번호 암호화 컨텍스트
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    비밀번호 검증

    Args:
        plain_password: 평문 비밀번호
        hashed_password: 해시된 비밀번호

    Returns:
        bool: 비밀번호 일치 여부
    """
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """
    비밀번호 해시 생성

    Args:
        password: 평문 비밀번호

    Returns:
        str: 해시된 비밀번호
    """
    return pwd_context.hash(password)


def get_user(email: str) -> Optional[dict]:
    """
    사용자 조회 (SQLite DB에서)

    Args:
        email: 사용자 이메일 (로그인 ID)

    Returns:
        dict: 사용자 정보 또는 None
    """
    user = UserDatabase.get_user_by_email(email)

    if user is None:
        return None

    return {
        "username": user["email"],
        "email": user["email"],
        "name": user["name"],
        "department": user["department"],
        "hashed_password": user["hashed_password"],
        "role": user["role"],
        "disabled": not bool(user["is_active"]),
        "must_change_password": bool(user["must_change_password"]),
        "user_id": user["id"]
    }


def authenticate_user(email: str, password: str) -> Optional[dict]:
    """
    사용자 인증

    Args:
        email: 사용자 이메일 (로그인 ID)
        password: 비밀번호

    Returns:
        dict: 인증된 사용자 정보 또는 None
    """
    print(f"[DEBUG] 로그인 시도: {email}")

    try:
        user = get_user(email)

        if not user:
            print(f"[DEBUG] 사용자를 찾을 수 없음: {email}")
            return None

        print(f"[DEBUG] 사용자 찾음: {user['name']} ({user['email']})")
        print(f"[DEBUG] 비밀번호 검증 중...")

        if not verify_password(password, user["hashed_password"]):
            print(f"[DEBUG] 비밀번호 불일치")
            return None

        print(f"[DEBUG] 로그인 성공!")
        return user

    except Exception as e:
        print(f"[DEBUG] 로그인 에러: {e}")
        import traceback
        traceback.print_exc()
        return None
