# 설치 가이드

이 시스템은 **Databricks** 또는 **MS SQL Server** 데이터베이스를 지원합니다. 환경변수 설정으로 사용할 데이터베이스를 선택할 수 있습니다.

## 빠른 시작

### 1. 백엔드 설정 (FastAPI)

```bash
cd backend

# 가상환경 생성
python -m venv venv

# 가상환경 활성화 (Windows)
venv\Scripts\activate
# 또는 (Linux/Mac)
source venv/bin/activate

# 패키지 설치
pip install -r requirements.txt

# 환경변수 설정 - .env 파일 생성
# 사용할 데이터베이스에 맞게 설정

# 서버 실행
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

백엔드 서버가 http://localhost:8000 에서 실행됩니다.
API 문서는 http://localhost:8000/docs 에서 확인할 수 있습니다.

### 2. 프론트엔드 설정 (React)

새 터미널을 열고:

```bash
cd frontend

# 패키지 설치
npm install

# 개발 서버 실행
npm run dev
```

프론트엔드 서버가 http://localhost:3000 에서 실행됩니다.

## 환경변수 설정

### 백엔드 (.env)

#### 데이터베이스 타입 선택
~~~~
먼저 사용할 데이터베이스 타입을 선택합니다:

```env
# 데이터베이스 타입 (databricks 또는 mssql)
DB_TYPE=databricks
```

#### Option 1: Databricks 사용

Databricks를 사용하는 경우 다음 정보를 설정합니다:

```env
DB_TYPE=databricks

DATABRICKS_SERVER_HOSTNAME=your-workspace.cloud.databricks.com
DATABRICKS_HTTP_PATH=/sql/1.0/warehouses/your-warehouse-id
DATABRICKS_ACCESS_TOKEN=dapi***
```

Databricks 정보 확인 방법:

1. Databricks 워크스페이스 접속
2. SQL Warehouses 메뉴
3. 사용할 Warehouse 선택
4. Connection Details 탭

**참고**: Databricks는 테이블 이름에 `pcc_partition.gold.` prefix를 사용합니다.

#### Option 2: MS SQL Server 사용

MS SQL Server를 사용하는 경우 다음 정보를 설정합니다:

```env
DB_TYPE=mssql

MSSQL_SERVER=your-server-address
MSSQL_DATABASE=your-database-name
MSSQL_UID=your-username
MSSQL_PWD=your-password
```

**참고**: MSSQL은 테이블 이름에 prefix를 사용하지 않습니다.

#### 알람 설정 (공통)

```env
ALERT_WINDOW_SIZE_MIN=60
ALERT_THRESHOLD=5
ALERT_COLOR=RED
```

#### JWT 인증 설정 (공통)

```env
# JWT Secret Key (프로덕션에서는 반드시 변경하세요!)
JWT_SECRET_KEY=your-secret-key-here-please-change-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

**중요:** 프로덕션 환경에서는 안전한 랜덤 문자열로 `JWT_SECRET_KEY`를 생성하세요.

```bash
# OpenSSL을 사용한 안전한 시크릿 키 생성
openssl rand -hex 32
```

생성된 키를 `.env` 파일의 `JWT_SECRET_KEY`에 입력합니다.

### 프론트엔드 (.env) - 선택사항

프록시를 사용하지 않는 경우:

```env
VITE_API_URL=http://localhost:8000/api
```

## 프로덕션 배포

### 백엔드

```bash
cd backend
pip install -r requirements.txt

# Gunicorn 사용
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000

# 또는 Uvicorn 직접 사용
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 프론트엔드

```bash
cd frontend
npm run build

# 빌드된 파일은 dist/ 폴더에 생성
# Nginx, Apache 등으로 서빙
```

Nginx 설정 예시:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /path/to/monitoring-app/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Docker 배포 (옵션)

Dockerfile 예시는 별도로 제공됩니다.

## SQL 쿼리 파일

SQL 쿼리는 데이터베이스 타입별로 분리되어 있습니다:

- `backend/app/sql_queries/databricks/` - Databricks용 SQL 쿼리
- `backend/app/sql_queries/mssql/` - MS SQL Server용 SQL 쿼리

시스템은 `DB_TYPE` 환경변수 설정에 따라 자동으로 해당 폴더의 쿼리를 사용합니다.

### 주요 쿼리 파일

- `get_product_recipe_list.sql` - 제품 레시피 목록 조회
- `get_daily_product_data_with_production.sql` - 일일 생산 데이터 조회
- `get_ng_history_with_intervals.sql` - NG 이력 조회
- `get_bucket_error.sql` - 수함 검사 오류 조회
- `get_communication_errors.sql` - 통신 오류 조회
- `get_hourly_ng_stats.sql` - 시간대별 NG 통계 조회
- `get_hourly_production.sql` - 시간대별 생산 데이터 조회

## 문제 해결

### 백엔드 연결 오류

#### Databricks 사용 시

1. `.env` 파일의 `DB_TYPE=databricks` 확인
2. Databricks 접속 정보 확인 (HOSTNAME, HTTP_PATH, ACCESS_TOKEN)
3. Access Token 유효성 확인
4. 네트워크/방화벽 설정 확인

#### MS SQL Server 사용 시

1. `.env` 파일의 `DB_TYPE=mssql` 확인
2. MSSQL 서버 주소 및 포트 확인
3. 데이터베이스 이름, 계정 정보 확인
4. SQL Server 서비스 실행 상태 확인
5. 네트워크/방화벽 설정 확인

### 프론트엔드 API 연결 오류

1. 백엔드 서버 실행 상태 확인
2. CORS 설정 확인
3. 브라우저 콘솔에서 에러 메시지 확인

### 데이터가 표시되지 않음

1. Databricks 쿼리 권한 확인
2. 데이터베이스 테이블 존재 여부 확인
3. 백엔드 로그 확인
