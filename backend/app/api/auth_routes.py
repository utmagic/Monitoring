"""
인증 관련 API 라우트
"""
from fastapi import APIRouter, HTTPException, status, Depends
from datetime import timedelta
from ..models.schemas import Token, LoginRequest, UserResponse
from ..auth.jwt import create_access_token
from ..auth.users import authenticate_user
from ..auth.dependencies import get_current_user
from ..config.settings import settings

router = APIRouter()


@router.post("/login", response_model=Token)
async def login(login_request: LoginRequest):
    """
    사용자 로그인 및 JWT 토큰 발급

    - **username**: 사용자명
    - **password**: 비밀번호

    Returns:
        Token: JWT access token
    """
    user = authenticate_user(login_request.username, login_request.password)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="사용자명 또는 비밀번호가 올바르지 않습니다",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # JWT 토큰 생성
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"], "role": user["role"]},
        expires_delta=access_token_expires
    )

    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """
    현재 로그인한 사용자 정보 조회

    Returns:
        UserResponse: 사용자 정보
    """
    return UserResponse(
        username=current_user["username"],
        role=current_user["role"],
        disabled=current_user.get("disabled", False),
        must_change_password=current_user.get("must_change_password", False)
    )


@router.post("/refresh", response_model=Token)
async def refresh_token(current_user: dict = Depends(get_current_user)):
    """
    JWT 토큰 갱신

    Returns:
        Token: 새로운 JWT access token
    """
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": current_user["username"], "role": current_user["role"]},
        expires_delta=access_token_expires
    )

    return {"access_token": access_token, "token_type": "bearer"}
