"""
FastAPI 인증 의존성 함수
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from .jwt import verify_token
from .users import get_user

# HTTP Bearer 토큰 스킴
security = HTTPBearer()


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """
    현재 로그인한 사용자 정보 반환

    Args:
        credentials: HTTP Authorization 헤더의 토큰

    Returns:
        dict: 사용자 정보

    Raises:
        HTTPException: 인증 실패 시
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="인증 정보를 확인할 수 없습니다",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # 토큰 검증
    token = credentials.credentials
    payload = verify_token(token)

    if payload is None:
        raise credentials_exception

    # 페이로드에서 사용자명 추출
    username: Optional[str] = payload.get("sub")
    if username is None:
        raise credentials_exception

    # 사용자 정보 조회
    user = get_user(username)
    if user is None:
        raise credentials_exception

    if user.get("disabled", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="비활성화된 사용자입니다"
        )

    return user


async def get_current_active_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """
    관리자 권한 확인

    Args:
        current_user: 현재 사용자 정보

    Returns:
        dict: 사용자 정보

    Raises:
        HTTPException: 관리자가 아닌 경우
    """
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="관리자 권한이 필요합니다"
        )
    return current_user
