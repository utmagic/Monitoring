"""
사용자 관리 API 라우트
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
import warnings
from anyio import to_thread
from passlib.context import CryptContext
from ..services import email_service
from ..models.schemas import (
    UserRegisterRequest, UserDetailResponse, UserUpdateRequest,
    PasswordChangeRequest, PasswordResetRequest
)
from ..database.user_db import UserDatabase, generate_random_password
from ..auth.dependencies import get_current_user, get_current_active_admin

# bcrypt 경고 무시
warnings.filterwarnings("ignore", message=".*trapped.*")
warnings.filterwarnings("ignore", category=UserWarning, module="passlib")
import logging
logging.getLogger("passlib").setLevel(logging.ERROR)

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_user(request: UserRegisterRequest):
    """
    회원가입 요청 (승인 대기 상태로 생성)
    """
    # 이메일 중복 확인
    existing_user = UserDatabase.get_user_by_email(request.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이미 등록된 이메일입니다"
        )

    # 임시 비밀번호 생성
    temp_password = generate_random_password()
    hashed_password = pwd_context.hash(temp_password)

    # 사용자 생성 (비활성화 상태, 비밀번호 변경 필수)
    user_id = UserDatabase.create_user(
        name=request.name,
        department=request.department,
        email=request.email,
        hashed_password=hashed_password,
        role="user",
        is_active=False,  # 관리자 승인 필요
        must_change_password=True
    )

    # 관리자에게 승인 요청 이메일 발송
    admin_user = UserDatabase.get_user_by_email("admin@hanwha.com")
    if admin_user:
        await to_thread.run_sync(
            email_service.send_registration_request_email,
            admin_user["email"],
            request.name,
            request.email,
            request.department
        )

    return {
        "message": "회원가입 요청이 완료되었습니다. 관리자 승인 후 이메일로 안내드립니다.",
        "user_id": user_id
    }


@router.get("/users", response_model=List[UserDetailResponse])
async def get_all_users(current_user: dict = Depends(get_current_active_admin)):
    """
    모든 사용자 조회 (관리자 전용)
    """
    users = UserDatabase.get_all_users()

    return [
        UserDetailResponse(
            id=user["id"],
            name=user["name"],
            department=user["department"],
            email=user["email"],
            role=user["role"],
            is_active=bool(user["is_active"]),
            must_change_password=bool(user["must_change_password"]),
            created_at=user["created_at"],
            updated_at=user["updated_at"]
        )
        for user in users
    ]


@router.get("/users/pending", response_model=List[UserDetailResponse])
async def get_pending_users(current_user: dict = Depends(get_current_active_admin)):
    """
    승인 대기 중인 사용자 조회 (관리자 전용)
    """
    users = UserDatabase.get_pending_users()

    return [
        UserDetailResponse(
            id=user["id"],
            name=user["name"],
            department=user["department"],
            email=user["email"],
            role=user["role"],
            is_active=bool(user["is_active"]),
            must_change_password=bool(user["must_change_password"]),
            created_at=user["created_at"],
            updated_at=user["updated_at"]
        )
        for user in users
    ]


@router.post("/users/{user_id}/approve")
async def approve_user(user_id: int, current_user: dict = Depends(get_current_active_admin)):
    """
    사용자 승인 (관리자 전용)
    """
    user = UserDatabase.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다"
        )

    # 사용자 활성화
    UserDatabase.activate_user(user_id)

    # 환영 이메일 발송 (임시 비밀번호 포함)
    temp_password = generate_random_password()
    hashed_password = pwd_context.hash(temp_password)
    UserDatabase.update_user(user_id, hashed_password=hashed_password, must_change_password=True)

    # 이메일 발송
    await to_thread.run_sync(
        email_service.send_welcome_email,
        user["email"],
        user["name"],
        temp_password
    )

    return {"message": "사용자가 승인되었습니다"}


@router.put("/users/{user_id}", response_model=UserDetailResponse)
async def update_user(
    user_id: int,
    request: UserUpdateRequest,
    current_user: dict = Depends(get_current_active_admin)
):
    """
    사용자 정보 수정 (관리자 전용)
    """
    user = UserDatabase.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다"
        )

    # 업데이트할 필드만 추출
    update_data = request.model_dump(exclude_unset=True)

    if update_data:
        UserDatabase.update_user(user_id, **update_data)

    # 업데이트된 사용자 정보 반환
    updated_user = UserDatabase.get_user_by_id(user_id)

    return UserDetailResponse(
        id=updated_user["id"],
        name=updated_user["name"],
        department=updated_user["department"],
        email=updated_user["email"],
        role=updated_user["role"],
        is_active=bool(updated_user["is_active"]),
        must_change_password=bool(updated_user["must_change_password"]),
        created_at=updated_user["created_at"],
        updated_at=updated_user["updated_at"]
    )


@router.delete("/users/{user_id}")
async def delete_user(user_id: int, current_user: dict = Depends(get_current_active_admin)):
    """
    사용자 삭제 (관리자 전용)
    """
    user = UserDatabase.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다"
        )

    # 자기 자신은 삭제할 수 없음
    if user["email"] == current_user["email"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="자기 자신은 삭제할 수 없습니다"
        )

    UserDatabase.delete_user(user_id)

    return {"message": "사용자가 삭제되었습니다"}


@router.post("/password/change")
async def change_password(request: PasswordChangeRequest, current_user: dict = Depends(get_current_user)):
    """
    비밀번호 변경 (로그인한 사용자)
    """
    user = UserDatabase.get_user_by_email(current_user["email"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다"
        )

    # 현재 비밀번호 확인
    if not pwd_context.verify(request.current_password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="현재 비밀번호가 올바르지 않습니다"
        )

    # 새 비밀번호 해시
    new_hashed_password = pwd_context.hash(request.new_password)

    # 비밀번호 업데이트
    UserDatabase.update_user(user["id"], hashed_password=new_hashed_password, must_change_password=False)

    return {"message": "비밀번호가 변경되었습니다"}


@router.post("/password/reset/request")
async def request_password_reset(request: PasswordResetRequest):
    """
    비밀번호 초기화 요청 (로그인 없이 가능)
    """
    user = UserDatabase.get_user_by_email(request.email)
    if not user:
        # 보안을 위해 사용자가 없어도 성공 메시지 반환
        return {"message": "이메일이 등록되어 있다면 비밀번호 초기화 안내가 발송됩니다"}

    # 임시 비밀번호 생성
    temp_password = generate_random_password()
    hashed_password = pwd_context.hash(temp_password)

    # 비밀번호 업데이트
    UserDatabase.update_user(user["id"], hashed_password=hashed_password, must_change_password=True)

    # 비밀번호 초기화 이메일 발송
    await to_thread.run_sync(
        email_service.send_password_reset_email,
        user["email"],
        user["name"],
        temp_password,
        False  # by_admin=False
    )

    return {"message": "이메일이 등록되어 있다면 비밀번호 초기화 안내가 발송됩니다"}


@router.post("/users/{user_id}/password/reset")
async def admin_reset_password(user_id: int, current_user: dict = Depends(get_current_active_admin)):
    """
    사용자 비밀번호 초기화 (관리자 전용)
    """
    user = UserDatabase.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다"
        )

    # 임시 비밀번호 생성
    temp_password = generate_random_password()
    hashed_password = pwd_context.hash(temp_password)

    # 비밀번호 업데이트
    UserDatabase.update_user(user_id, hashed_password=hashed_password, must_change_password=True)

    # 비밀번호 초기화 이메일 발송
    await to_thread.run_sync(
        email_service.send_password_reset_email,
        user["email"],
        user["name"],
        temp_password,
        True  # by_admin=True
    )

    return {"message": "비밀번호가 초기화되었습니다. 사용자에게 이메일이 발송되었습니다"}
