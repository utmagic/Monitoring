# 전자뇌관 모니터링 시스템

제조 라인의 불량 현황을 실시간으로 모니터링하는 대시보드 애플리케이션입니다.

## 📋 프로젝트 개요

전자뇌관 제조 과정에서 발생하는 NG(불량) 데이터를 Databricks 또는 MSSQL에서 가져와 실시간으로 시각화하는 웹 기반 모니터링 시스템입니다.

### 주요 기능

- **JWT 인증 시스템**: 안전한 토큰 기반 인증 및 권한 관리
- **사용자 관리**: 회원가입, 로그인, 비밀번호 변경, 계정 관리
- **실시간 생산 지표**: 양품, 불량, 양품률 표시
- **NG 순위 분석**: 일일 불량 발생 순위 및 비율
- **공정별 분류**: PCB 조립, 각선권취, 각선조립, 뇌관조립, 수함포장 등 6개 그룹
- **이력 추적**: NG 발생 이력 상세 조회 및 필터링
- **알람 기능**: 60분 내 5회 이상 발생 시 RED 강조 표시
- **자동 새로고침**: 60초마다 데이터 자동 업데이트
- **생산기간 선택**: 실시간(최근 12시간) 또는 사용자 정의 시간 범위 선택
- **수함포장 검사**: 수함수량, 통신검사 이상, 트레이별 불량 현황 조회
- **시간대별 NG 통계**: 시간대별 불량 현황 (양품, 불량 수량 포함)
- **엑셀 내보내기**: NG 이력 및 검사 데이터 Excel 파일로 다운로드

---

## 🏗️ 프로젝트 구조

```
monitoring-app/
├── frontend/                         # React + Vite 프론트엔드
│   ├── src/
│   │   ├── components/               # 재사용 가능한 컴포넌트
│   │   │   ├── Navigation.jsx        # 네비게이션 바
│   │   │   ├── DashboardLayout.jsx   # 메인 레이아웃
│   │   │   ├── MetricCard.jsx        # 지표 카드
│   │   │   ├── NGRankingTable.jsx    # NG 순위 테이블
│   │   │   ├── NGHistoryTable.jsx    # NG 이력 테이블
│   │   │   ├── PackagingCheckView.jsx # 수함포장 검사 뷰
│   │   │   └── ProtectedRoute.jsx    # 인증 보호 라우트
│   │   ├── pages/                    # 페이지 컴포넌트
│   │   │   ├── Login.jsx             # 로그인
│   │   │   ├── Register.jsx          # 회원가입
│   │   │   ├── ChangePassword.jsx    # 비밀번호 변경
│   │   │   ├── Dash2_1.jsx           # 2-1호기 대시보드
│   │   │   ├── Dash1.jsx             # 1호기 대시보드
│   │   │   └── Settings.jsx          # 사용자 관리 설정
│   │   ├── services/
│   │   │   ├── api.js                # Axios API 클라이언트
│   │   │   ├── authService.js        # 인증 서비스
│   │   │   └── userService.js        # 사용자 관리 서비스
│   │   ├── hooks/
│   │   │   └── useAutoRefresh.js     # 자동 새로고침 훅
│   │   ├── App.jsx                   # 메인 라우터
│   │   └── main.jsx                  # 진입점
│   ├── package.json
│   └── vite.config.js
│
└── backend/                          # FastAPI 백엔드
    ├── app/
    │   ├── main.py                   # FastAPI 앱 진입점
    │   ├── api/
    │   │   ├── routes.py             # 모니터링 API 엔드포인트
    │   │   ├── auth_routes.py        # 인증 API 엔드포인트
    │   │   └── user_routes.py        # 사용자 관리 API
    │   ├── auth/                     # 인증 모듈
    │   │   ├── jwt.py                # JWT 토큰 생성/검증
    │   │   ├── dependencies.py       # 인증 의존성
    │   │   └── users.py              # 사용자 DB 관리
    │   ├── config/
    │   │   ├── settings.py           # 환경변수 설정
    │   │   └── ng_groups.py          # NG 그룹 분류 및 색상
    │   ├── models/
    │   │   └── schemas.py            # Pydantic 데이터 모델
    │   ├── services/
    │   │   └── email_service.py      # 이메일 발송 서비스
    │   ├── database/
    │   │   ├── connection.py         # DB 싱글톤 연결 (Databricks/MSSQL)
    │   │   ├── common.py             # 공통 DB 유틸리티
    │   │   └── user_db.py            # SQLite 사용자 DB
    │   ├── sql_queries/              # SQL 쿼리 파일
    │   │   ├── databricks/           # Databricks SQL 쿼리
    │   │   └── mssql/                # MSSQL SQL 쿼리
    │   ├── utils/
    │   │   └── query_loader.py       # SQL 쿼리 로더
    │   └── monitoring/
    │       ├── dashboard.py          # 대시보드 서비스
    │       └── cache.py              # 메모리 캐시 (60초 TTL)
    ├── requirements.txt
    ├── users.db                      # SQLite 사용자 데이터베이스
    └── init_fresh_db.py              # DB 초기화 스크립트
```

---

## 🚀 시작하기

### 필수 요구사항

- **Python**: 3.9 이상
- **Node.js**: 18 이상
- **데이터베이스**: Databricks 또는 MSSQL 액세스 권한

### 백엔드 설정

1. **가상환경 생성 및 활성화**
   ```bash
   cd backend
   python -m venv venv

   # Windows
   venv\Scripts\activate

   # macOS/Linux
   source venv/bin/activate
   ```

2. **의존성 설치**
   ```bash
   pip install -r requirements.txt
   ```

3. **환경변수 설정**

   `.env` 파일을 생성하고 데이터베이스 정보를 입력합니다:

   ```ini
   # 데이터베이스 타입 선택 (databricks 또는 mssql)
   DB_TYPE=databricks

   # Databricks 연결 설정
   DATABRICKS_SERVER_HOSTNAME=your-databricks-hostname.cloud.databricks.com
   DATABRICKS_HTTP_PATH=/sql/1.0/warehouses/your-warehouse-id
   DATABRICKS_ACCESS_TOKEN=your-access-token-here

   # MS SQL 연결 설정
   MSSQL_SERVER=your-mssql-server
   MSSQL_DATABASE=your-database-name
   MSSQL_UID=your-username
   MSSQL_PWD=your-password

   # 알람 설정
   ALERT_WINDOW_SIZE_MIN=60        # 알람 감시 시간 (분)
   ALERT_THRESHOLD=5              # 알람 임계값 (발생 횟수)
   ALERT_COLOR=RED

   # JWT 인증 설정
   JWT_SECRET_KEY=your-secret-key-here-please-change-in-production
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60  # 토큰 만료 시간 (분)
   ```

   **보안 권장사항**: 프로덕션 환경에서는 `JWT_SECRET_KEY`를 안전한 랜덤 문자열로 변경하세요.
   ```bash
   # 안전한 시크릿 키 생성 (OpenSSL 사용)
   openssl rand -hex 32
   ```

4. **백엔드 실행**
   ```bash
   # 개발 모드 (Hot Reload)
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

   # 프로덕션 모드
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```

   서버가 시작되면: http://localhost:8000

### 프론트엔드 설정

1. **의존성 설치**
   ```bash
   cd frontend
   npm install
   ```

2. **개발 서버 실행**
   ```bash
   npm run dev
   ```

   개발 서버가 시작되면: http://localhost:3000

3. **프로덕션 빌드**
   ```bash
   npm run build
   ```

   빌드된 파일은 `dist/` 폴더에 생성됩니다.

---

## 📡 API 엔드포인트

### Base URL
- 개발: `http://localhost:8000/api`
- 프로덕션: `{YOUR_DOMAIN}/api`

### 주요 엔드포인트

#### 인증 API

##### 1. 로그인 (JWT 토큰 발급)

```http
POST /api/auth/login
```

**요청 본문:**

```json
{
  "username": "admin@hanwha.com",
  "password": "password123"
}
```

**응답 예시:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**기본 사용자 계정:**

- 관리자: `username: admin@hanwha.com`, `password: password123`
- 일반 사용자: `username: user@hanwha.com`, `password: password123`

**참고:** 회원가입 시 관리자 승인이 필요하며, 승인 후 이메일로 임시 비밀번호가 발송됩니다.

##### 2. 현재 사용자 정보 조회

```http
GET /api/auth/me
```

**헤더:**

```
Authorization: Bearer {access_token}
```

**응답 예시:**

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

##### 3. 토큰 갱신

```http
POST /api/auth/refresh
```

**헤더:**

```
Authorization: Bearer {access_token}
```

**응답 예시:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

#### 사용자 관리 API

##### 1. 회원가입 (관리자 승인 대기)

```http
POST /api/users/register
```

**요청 본문:**

```json
{
  "name": "홍길동",
  "department": "생산팀",
  "email": "hong@hanwha.com"
}
```

**응답 예시:**

```json
{
  "message": "회원가입 요청이 제출되었습니다. 관리자 승인 후 이메일로 로그인 정보가 발송됩니다.",
  "email": "hong@hanwha.com"
}
```

##### 2. 사용자 목록 조회 (관리자 전용)

```http
GET /api/users
```

**헤더:**

```
Authorization: Bearer {access_token}
```

##### 3. 사용자 승인 및 활성화 (관리자 전용)

```http
PUT /api/users/{username}/approve
```

##### 4. 사용자 삭제 (관리자 전용)

```http
DELETE /api/users/{username}
```

##### 5. 비밀번호 변경

```http
POST /api/users/change-password
```

**요청 본문:**

```json
{
  "current_password": "old_password",
  "new_password": "new_password"
}
```

#### 모니터링 API

##### 1. 대시보드 데이터 조회
```http
GET /api/dashboard
```

**쿼리 파라미터:**
- `from_time` (선택): 시작 시간 (YYYY-MM-DD HH:MM:SS)
- `to_time` (선택): 종료 시간 (YYYY-MM-DD HH:MM:SS)

**기본값:** 당일 07:00 ~ 현재 시간

**응답 예시:**
```json
{
  "current_time": "2026-01-22 15:30:00",
  "product_code": "FHX2013006U",
  "recipe": "미국ARI_0513_STD_F_6M_...",
  "metrics": {
    "ok_count": 1250,
    "ng_count": 45,
    "ok_ratio": 96.53,
    "total_count": 1295
  },
  "ng_ranking": [
    {
      "ng_name": "뇌관조립 불량",
      "ng_count": 12,
      "ratio": 26.67
    }
  ],
  "pcb_ng_list": [...],
  "pcb_ng_total": 8,
  "exception_list": [...],
  "exception_total": 3,
  "ng_history": [...],
  "alert_ng_list": ["뇌관조립 불량"]
}
```

#### 2. 수함포장 검사 데이터 조회
```http
GET /api/packaging/bucket-error
```

**쿼리 파라미터:**
- `from_time` (선택): 시작 시간 (YYYY-MM-DD HH:MM:SS)
- `to_time` (선택): 종료 시간 (YYYY-MM-DD HH:MM:SS)
- `product_recipe` (선택): 제품 레시피 필터

**응답:** 수함수량, 통신검사 이상, 트레이별 불량 데이터

#### 3. 시간대별 NG 통계 조회
```http
GET /api/packaging/hourly-ng-stats
```

**쿼리 파라미터:**
- `from_time` (선택): 시작 시간 (YYYY-MM-DD HH:MM:SS)
- `to_time` (선택): 종료 시간 (YYYY-MM-DD HH:MM:SS)
- `product_recipe` (선택): 제품 레시피 필터

**응답:** 시간대별 불량 현황 (양품, 불량 수량 포함)

#### 4. 헬스 체크
```http
GET /api/health
```

**응답:**
```json
{
  "status": "ok",
  "database": "connected"
}
```

---

## 🎨 주요 화면

### 1. Navigation Bar
- 파란색 그라데이션 배경
- 2-1호기, 1호기, Settings 메뉴
- 활성화된 메뉴는 흰색 배경으로 강조

### 2. Dashboard Header
- 제품코드 & Recipe 정보
- 생산기간 선택 (실시간 / 사용자 정의)
- 업데이트 일시 표시

### 3. 생산 지표 카드
- 양품 (파란색)
- 불량 (핑크색)
- 양품률 (초록색)

### 4. NG 순위 테이블
- 일일 발생 순위
- 클릭 시 이력 테이블 필터링

### 5. NG 이력 테이블
- 발생 시간, 카테고리, 상세 정보
- 공정별 색상 구분
- 60분 내 5회 이상 발생 시 RED 강조

---

## 🎯 NG 그룹 분류

| 그룹 | 공정명 | 색상 | 항목 수 |
|------|--------|------|---------|
| GROUP1 | PCB 조립 | #FF9933 (주황) | 10개 |
| GROUP2 | 각선권취 | #FFFF99 (노랑) | 8개 |
| GROUP3 | 각선조립 | #99FF99 (초록) | 80개 |
| GROUP4 | 공통 | white | 3개 |
| GROUP5 | 뇌관조립 | #3399FF (파랑) | 70개 |
| GROUP6 | 수함포장 | #6600FF (보라) | 7개 |

**예외 항목** (생산 집계 제외):
- 융착부 폐기
- 샘플링
- PCB모듈Rework

---

## 🔧 주요 기술 스택

### 프론트엔드
- **React** 18.3.1 - UI 라이브러리
- **React Router** 7.1.3 - 라우팅
- **Axios** 1.7.9 - HTTP 클라이언트
- **Tailwind CSS** 4.0.0 - 스타일링
- **Vite** 6.0.7 - 빌드 도구
- **XLSX** 0.18.5 - 엑셀 내보내기

### 백엔드

- **FastAPI** 0.128.0 - 웹 프레임워크
- **Uvicorn** 0.40.0 - ASGI 서버
- **Pydantic** 2.12.5 - 데이터 검증
- **PyJWT** 2.10.1 - JWT 토큰 인증
- **Passlib** 1.7.4 & **Bcrypt** 4.2.1 - 비밀번호 해싱
- **Databricks SQL Connector** 4.2.4 - Databricks 연결
- **PyODBC** 5.3.0 - MSSQL 연결
- **Pandas** 2.3.3 - 데이터 처리
- **PyBreaker** 1.4.1 - Circuit Breaker 패턴

### 데이터베이스

- **Databricks SQL Warehouse** - 클라우드 데이터 플랫폼 (테이블 prefix: `pcc_partition.gold.`)
- **MS SQL Server** - 온프레미스 데이터베이스 (테이블 prefix 없음)

---

## ⚡ 성능 최적화

### 캐싱
- **메모리 캐시**: 60초 TTL로 Databricks 쿼리 결과 캐싱
- 동일한 시간 범위 쿼리 시 캐시 활용으로 응답 속도 향상

### 데이터베이스 연결
- **싱글톤 패턴**: DB 커넥션 재사용
- **재시도 로직**: 연결 실패 시 10초 대기 후 재시도

### 프론트엔드
- **자동 새로고침**: 60초 간격으로 최신 데이터 유지
- **조건부 렌더링**: 데이터 로딩 상태 관리
- **Tailwind CSS**: JIT 컴파일로 최소 CSS 번들 크기

---

## 🔐 보안 고려사항

1. **JWT 인증**: Bearer 토큰 기반 안전한 인증 시스템
2. **비밀번호 암호화**: Bcrypt 알고리즘으로 비밀번호 해싱 저장
3. **환경변수 관리**: 민감한 정보(DB 토큰, JWT 시크릿)를 `.env` 파일로 관리 (Git 제외)
4. **CORS 설정**: FastAPI에서 허용된 Origin만 접근 가능 (프로덕션 환경에서는 특정 도메인으로 제한 필요)
5. **API 프록시**: 프론트엔드에서 직접 Databricks 접근 차단
6. **권한 관리**: 관리자 전용 API는 role 기반 접근 제어
7. **토큰 만료**: Access Token 60분 자동 만료 및 갱신 기능

---

## 📝 개발 가이드

### 새 대시보드 페이지 추가

1. **페이지 컴포넌트 생성**
   ```jsx
   // frontend/src/pages/DashNew.jsx
   import { monitoringApi } from '../services/api'
   import DashboardLayout from '../components/DashboardLayout'

   const DashNew = () => {
     return (
       <DashboardLayout
         title="새 대시보드"
         fetchDataFn={monitoringApi.getNewDashboard}
       />
     )
   }

   export default DashNew
   ```

2. **라우트 추가**
   ```jsx
   // frontend/src/App.jsx
   import DashNew from './pages/DashNew'

   <Route path="/new" element={<DashNew />} />
   ```

3. **네비게이션 메뉴 추가**
   ```jsx
   // frontend/src/components/Navigation.jsx
   const navItems = [
     // ...
     { path: '/new', label: '새 대시보드', icon: '📊' }
   ]
   ```

### API 엔드포인트 추가

1. **백엔드 서비스 함수 작성**
   ```python
   # backend/app/services/monitoring.py
   async def get_new_data():
       # 비즈니스 로직 구현
       pass
   ```

2. **라우트 추가**
   ```python
   # backend/app/api/routes.py
   @router.get("/new-endpoint")
   async def get_new_endpoint():
       return await get_new_data()
   ```

3. **프론트엔드 API 클라이언트 추가**
   ```javascript
   // frontend/src/services/api.js
   export const monitoringApi = {
     // ...
     getNewDashboard: () => api.get('/new-endpoint').then(res => res.data)
   }
   ```

---

## 🐛 트러블슈팅

### 백엔드 연결 실패
```
Error: Failed to connect to Databricks
```

**해결 방법:**
1. `.env` 파일의 DB_TYPE 설정 확인 (databricks 또는 mssql)
2. Databricks 사용 시: 호스트명, HTTP Path, Access Token 확인
3. MSSQL 사용 시: 서버 주소, 데이터베이스명, 계정 정보 확인
4. 네트워크 연결 상태 확인

### 프론트엔드 API 호출 실패
```
Error: Network Error
```

**해결 방법:**
1. 백엔드 서버가 실행 중인지 확인 (http://localhost:8000)
2. `vite.config.js`의 프록시 설정 확인
3. CORS 설정 확인

### 데이터가 표시되지 않음

**해결 방법:**
1. 브라우저 콘솔에서 에러 메시지 확인
2. 네트워크 탭에서 API 응답 확인
3. Databricks 테이블 데이터 존재 여부 확인

---

## 📄 라이선스

이 프로젝트는 내부 사용을 위한 모니터링 시스템입니다.

---

## 👥 기여자

개발 및 유지보수: 내부 개발팀

---

## 📝 최근 변경사항

### 2026-01-30

- **1차 개발 완료 및 최적화**:
  - 보안 강화: Login 페이지에서 기본 계정 정보 노출 제거
  - 코드 품질 향상: 불필요한 로그 및 주석 정리
  - 문서 최신화: README.md 및 관련 문서 업데이트

### 2026-01-28

- **JWT 인증 시스템 구축**:
  - 이메일 기반 로그인 시스템
  - 회원가입 및 관리자 승인 프로세스
  - 비밀번호 변경 기능
  - 사용자 역할 관리 (admin/user)
  - SQLite 기반 사용자 데이터베이스
- **데이터베이스 지원 확대**: MS SQL Server 지원 추가 (Databricks와 전환 가능)
- **SQL 쿼리 구조화**: Databricks와 MSSQL 쿼리를 별도 폴더로 분리 관리
- **시간대별 NG 통계 개선**: 양품 수량 데이터 추가
- **UI/UX 개선**:
  - ProtectedRoute 컴포넌트로 라우트 보호
  - 세련된 로그인/회원가입 페이지 디자인
  - Navigation 컴포넌트에 로그아웃 기능 추가
  - Settings 페이지에서 사용자 관리 기능 (관리자 전용)

---
