# JWT 인증 가이드

이 문서는 전자뇌관 모니터링 시스템의 JWT(JSON Web Token) 인증 기능 사용법을 설명합니다.

## 📋 목차

- [개요](#개요)
- [환경 설정](#환경-설정)
- [API 사용법](#api-사용법)
- [프론트엔드 연동](#프론트엔드-연동)
- [보안 권장사항](#보안-권장사항)
- [문제 해결](#문제-해결)

## 개요

JWT 인증은 사용자 인증 및 API 보안을 위한 토큰 기반 인증 방식입니다.

### 주요 기능

- **토큰 기반 인증**: 사용자 로그인 시 JWT 토큰 발급
- **상태 비저장(Stateless)**: 서버에서 세션을 유지하지 않음
- **만료 시간 관리**: 설정된 시간 후 토큰 자동 만료
- **역할 기반 접근 제어**: 사용자 역할(admin, user)에 따른 권한 관리

## 환경 설정

### 1. 필수 패키지 설치

```bash
cd backend
pip install -r requirements.txt
```

다음 패키지들이 자동으로 설치됩니다:
- `PyJWT==2.10.1` - JWT 토큰 생성/검증
- `passlib==1.7.4` - 비밀번호 해싱
- `bcrypt==4.2.1` - Bcrypt 암호화

### 2. 환경변수 설정

`backend/.env` 파일에 다음 설정을 추가합니다:

```env
# JWT 인증 설정
JWT_SECRET_KEY=your-secret-key-here-please-change-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

#### 안전한 시크릿 키 생성

프로덕션 환경에서는 반드시 안전한 랜덤 키를 생성하세요:

```bash
# OpenSSL 사용
openssl rand -hex 32

# Python 사용
python -c "import secrets; print(secrets.token_hex(32))"
```

생성된 키를 `JWT_SECRET_KEY`에 입력합니다.

## API 사용법

### 1. 로그인 (토큰 발급)

**엔드포인트:** `POST /api/auth/login`

**요청:**

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin@hanwha.com",
    "password": "password123"
  }'
```

**응답:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### 2. 인증이 필요한 API 호출

발급받은 토큰을 `Authorization` 헤더에 포함하여 요청합니다:

```bash
curl -X GET http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**응답:**

```json
{
  "username": "admin@hanwha.com",
  "email": "admin@hanwha.com",
  "name": "관리자",
  "department": "IT",
  "role": "admin",
  "disabled": false,
  "must_change_password": false
}
```

### 3. 토큰 갱신

토큰이 만료되기 전에 새 토큰을 발급받을 수 있습니다:

**엔드포인트:** `POST /api/auth/refresh`

```bash
curl -X POST http://localhost:8000/api/auth/refresh \
  -H "Authorization: Bearer {현재_토큰}"
```

**응답:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

## 기본 사용자 계정

시스템에는 다음 기본 계정이 설정되어 있습니다:

| 사용자명 (이메일) | 비밀번호 | 역할 | 설명 |
| ---------------- | ------- | ---- | ---- |
| admin@hanwha.com | password123 | admin | 관리자 계정 |
| user@hanwha.com | password123 | user | 일반 사용자 계정 |

**중요:** 프로덕션 환경에서는 반드시 비밀번호를 변경하세요!

### 사용자 추가 방법

#### 방법 1: 회원가입 시스템 사용 (권장)

1. `/register` 페이지에서 회원가입 신청
2. 관리자가 `/settings` 페이지에서 승인
3. 승인 시 임시 비밀번호가 이메일로 발송됨
4. 최초 로그인 후 비밀번호 변경 필수

#### 방법 2: 데이터베이스 직접 추가

SQLite 사용자 데이터베이스(`backend/users.db`)에 직접 사용자를 추가할 수 있습니다:

```python
# backend/init_fresh_db.py 스크립트 사용
from app.database.user_db import create_user

create_user(
    username="newuser@hanwha.com",
    email="newuser@hanwha.com",
    name="신규 사용자",
    department="생산팀",
    hashed_password="{생성된_해시값}",
    role="user",
    must_change_password=True
)
```

비밀번호 해시 생성:

```python
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
hashed = pwd_context.hash("새비밀번호")
print(hashed)
```

## 프론트엔드 연동

### Axios를 사용한 예제

```javascript
import axios from 'axios';

// 1. 로그인
const login = async (username, password) => {
  try {
    const response = await axios.post('/api/auth/login', {
      username,
      password
    });

    const { access_token } = response.data;

    // 토큰을 localStorage에 저장
    localStorage.setItem('access_token', access_token);

    return access_token;
  } catch (error) {
    console.error('로그인 실패:', error);
    throw error;
  }
};

// 2. Axios 인터셉터 설정 (모든 요청에 토큰 자동 추가)
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. 인증이 필요한 API 호출
const fetchDashboard = async () => {
  try {
    const response = await axios.get('/api/dashboard');
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      // 토큰 만료 시 로그인 페이지로 이동
      window.location.href = '/login';
    }
    throw error;
  }
};

// 4. 로그아웃
const logout = () => {
  localStorage.removeItem('access_token');
  window.location.href = '/login';
};
```

## 기존 API에 인증 적용하기

기본적으로 모니터링 API는 인증 없이 사용할 수 있습니다. 인증을 요구하려면 다음과 같이 수정합니다:

### 방법 1: 개별 엔드포인트에 인증 추가

`backend/app/api/routes.py` 파일을 수정:

```python
from fastapi import Depends
from ..auth.dependencies import get_current_user

@router.get("/dashboard", response_model=MonitoringDashboard)
async def get_dashboard(
    from_time: Optional[str] = Query(None),
    to_time: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)  # 인증 추가
):
    # current_user에는 로그인한 사용자 정보가 포함됩니다
    dashboard_data = monitoring_service.get_dashboard_data(from_time, to_time)
    return dashboard_data
```

### 방법 2: 관리자 권한만 허용

```python
from ..auth.dependencies import get_current_active_admin

@router.get("/dashboard", response_model=MonitoringDashboard)
async def get_dashboard(
    from_time: Optional[str] = Query(None),
    to_time: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_active_admin)  # 관리자만 허용
):
    dashboard_data = monitoring_service.get_dashboard_data(from_time, to_time)
    return dashboard_data
```

## 보안 권장사항

### 1. 시크릿 키 관리

- ✅ **DO**: 안전한 랜덤 문자열 사용 (최소 32바이트)
- ✅ **DO**: `.env` 파일을 `.gitignore`에 추가
- ❌ **DON'T**: 시크릿 키를 코드에 하드코딩
- ❌ **DON'T**: 기본값(`your-secret-key-here`) 그대로 사용

### 2. 토큰 만료 시간

- 개발 환경: 60분 (현재 기본값)
- 프로덕션 환경: 15-30분 권장
- 민감한 작업: 5-10분 권장

### 3. HTTPS 사용

프로덕션 환경에서는 반드시 HTTPS를 사용하세요:

```python
# main.py에 추가
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        HTTPSRedirectMiddleware
    )
```

### 4. 비밀번호 정책

- 최소 8자 이상
- 대소문자, 숫자, 특수문자 조합
- 정기적인 비밀번호 변경

### 5. 토큰 저장

- ✅ **DO**: HttpOnly 쿠키 사용 (XSS 방지)
- ⚠️ **CAUTION**: localStorage 사용 시 XSS 취약점 주의
- ❌ **DON'T**: sessionStorage는 보안이 약함

## 문제 해결

### 1. 401 Unauthorized 에러

```json
{
  "detail": "인증 정보를 확인할 수 없습니다"
}
```

**원인:**
- 토큰이 없거나 유효하지 않음
- 토큰이 만료됨
- 잘못된 시크릿 키

**해결 방법:**
1. 토큰이 `Authorization: Bearer {token}` 형식으로 전송되는지 확인
2. 토큰 만료 시간 확인
3. `.env` 파일의 `JWT_SECRET_KEY` 확인

### 2. 403 Forbidden 에러

```json
{
  "detail": "관리자 권한이 필요합니다"
}
```

**원인:**
- 일반 사용자가 관리자 전용 API에 접근

**해결 방법:**
- 관리자 계정으로 로그인
- API 권한 확인

### 3. 로그인 실패

```json
{
  "detail": "사용자명 또는 비밀번호가 올바르지 않습니다"
}
```

**원인:**
- 잘못된 사용자명 또는 비밀번호
- 비활성화된 사용자 계정

**해결 방법:**
- 사용자명과 비밀번호 확인
- `users.py`에서 계정 상태 확인

### 4. 패키지 설치 오류

```bash
ERROR: Could not find a version that satisfies the requirement bcrypt
```

**해결 방법:**

```bash
# pip 업그레이드
pip install --upgrade pip

# 개별 설치 시도
pip install bcrypt
pip install passlib
pip install PyJWT
```

## API 문서

FastAPI는 자동으로 API 문서를 생성합니다:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

여기서 JWT 인증을 포함한 모든 API를 테스트할 수 있습니다.

### Swagger UI에서 인증 테스트하기

1. `/api/auth/login` 엔드포인트로 로그인
2. 응답에서 `access_token` 복사
3. 페이지 상단의 "Authorize" 버튼 클릭
4. `Bearer {access_token}` 입력 후 "Authorize" 클릭
5. 이제 인증이 필요한 API를 테스트할 수 있습니다

## 추가 정보

- [FastAPI 공식 문서 - Security](https://fastapi.tiangolo.com/tutorial/security/)
- [JWT.io](https://jwt.io/) - JWT 디버깅 도구
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
