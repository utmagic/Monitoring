from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ===== 인증 관련 스키마 =====

class Token(BaseModel):
    """JWT 토큰 응답"""
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    """토큰 페이로드 데이터"""
    username: Optional[str] = None


class LoginRequest(BaseModel):
    """로그인 요청"""
    username: str
    password: str


class UserResponse(BaseModel):
    """사용자 정보 응답"""
    username: str
    role: str
    disabled: bool = False
    must_change_password: bool = False


# ===== 사용자 관리 스키마 =====

class UserRegisterRequest(BaseModel):
    """회원가입 요청"""
    name: str
    department: str
    email: str


class UserDetailResponse(BaseModel):
    """사용자 상세 정보 응답"""
    id: int
    name: str
    department: str
    email: str
    role: str
    is_active: bool
    must_change_password: bool
    created_at: str
    updated_at: str


class UserUpdateRequest(BaseModel):
    """사용자 정보 수정 요청"""
    name: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class PasswordChangeRequest(BaseModel):
    """비밀번호 변경 요청"""
    current_password: str
    new_password: str


class PasswordResetRequest(BaseModel):
    """비밀번호 초기화 요청"""
    email: str


# ===== 모니터링 관련 스키마 =====


class NGRankingItem(BaseModel):
    """NG 순위 항목"""
    ng_name: str
    ng_count: int
    ratio: Optional[float] = None
    avg_cycle_minutes: Optional[float] = None
    ng_category: Optional[str] = None
    background_color: Optional[str] = None


class ProductionMetrics(BaseModel):
    """생산 지표"""
    ok_count: int
    ng_count: int
    ok_ratio: float
    total_count: int


class NGHistoryItem(BaseModel):
    """NG 이력 항목"""
    ng_category: str
    ng_name: str
    occurrence_time: str
    detonator_id: Optional[str]
    winding_unit_index: Optional[str]
    cavity: Optional[int]
    tray_info: Optional[str]
    avg_cycle_minutes: Optional[float]
    v_cid: Optional[str]
    qrcode: Optional[str]
    recipe_name: Optional[str]
    product_code: Optional[str]
    background_color: str
    alert: bool = False


class MonitoringDashboard(BaseModel):
    """모니터링 대시보드 데이터"""
    current_time: str
    product_code: str
    recipe: str
    metrics: ProductionMetrics
    ng_ranking: List[NGRankingItem]
    pcb_ng_list: List[NGRankingItem]
    pcb_ng_total: int
    exception_list: List[NGRankingItem]
    exception_total: int
    ng_history: List[NGHistoryItem]
    alert_ng_list: List[str]
