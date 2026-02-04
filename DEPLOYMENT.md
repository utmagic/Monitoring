# 서버 배포 가이드

이 문서는 모니터링 애플리케이션을 새로운 서버로 이전하고 설치하는 방법을 설명합니다.

## 📋 목차

1. [사전 준비사항](#사전-준비사항)
2. [프로젝트 파일 이전](#프로젝트-파일-이전)
3. [백엔드 설정](#백엔드-설정)
4. [프론트엔드 설정](#프론트엔드-설정)
5. [Nginx 설정 (선택)](#nginx-설정-선택)
6. [서비스 실행](#서비스-실행)
7. [자동 시작 설정](#자동-시작-설정)
8. [확인 및 테스트](#확인-및-테스트)
9. [문제 해결](#문제-해결)

---

## 사전 준비사항

### 시스템 요구사항

#### 운영체제
- **Windows Server 2016** 이상 또는 **Ubuntu 20.04** 이상
- 최소 **4GB RAM**, 권장 **8GB RAM**
- 최소 **10GB** 여유 디스크 공간

#### 필수 소프트웨어

1. **Python 3.9 이상**
   ```bash
   # 버전 확인
   python --version

   # Windows: https://www.python.org/downloads/
   # Ubuntu:
   sudo apt update
   sudo apt install python3 python3-pip python3-venv
   ```

2. **Node.js 18 이상 & npm**
   ```bash
   # 버전 확인
   node --version
   npm --version

   # Windows: https://nodejs.org/
   # Ubuntu:
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

3. **Git** (선택사항, 파일 전송용)
   ```bash
   # 버전 확인
   git --version

   # Windows: https://git-scm.com/download/win
   # Ubuntu:
   sudo apt install git
   ```

4. **Nginx** (프로덕션 환경 권장)
   ```bash
   # Windows: http://nginx.org/en/download.html
   # Ubuntu:
   sudo apt install nginx
   ```

#### 네트워크 요구사항

- 서버 방화벽에서 다음 포트 개방:
  - **8000**: FastAPI 백엔드 (또는 방화벽 내부만 허용)
  - **3000**: React 개발 서버 (개발 환경만 해당)
  - **80/443**: Nginx (프로덕션 환경)
- **Databricks** 또는 **MS SQL Server**에 대한 네트워크 접근 권한
- 이메일 발송을 위한 **SMTP 서버** 접근 (회원가입 기능 사용 시)

---

## 프로젝트 파일 이전

### 방법 1: Git을 사용한 이전 (권장)

```bash
# 새 서버에서 실행
cd /path/to/installation/directory
git clone <repository-url>
cd monitoring-app
```

### 방법 2: 파일 압축 및 복사

#### 원본 서버에서:
```bash
# 프로젝트 디렉토리로 이동
cd c:\workspace\Code\monitoring-app

# 필요한 파일만 압축 (node_modules와 venv 제외)
# Windows (7-Zip 사용)
7z a monitoring-app.zip . -xr!node_modules -xr!venv -xr!.git -xr!__pycache__ -xr!*.pyc

# Linux/Mac
tar -czf monitoring-app.tar.gz \
  --exclude=node_modules \
  --exclude=venv \
  --exclude=.git \
  --exclude=__pycache__ \
  --exclude=*.pyc \
  .
```

#### 새 서버로 파일 전송:
```bash
# SCP 사용 (Linux/Mac)
scp monitoring-app.tar.gz user@new-server:/path/to/destination/

# 또는 FTP, USB 드라이브 등 사용
```

#### 새 서버에서 압축 해제:
```bash
# Linux/Mac
cd /path/to/destination
tar -xzf monitoring-app.tar.gz

# Windows (7-Zip)
# GUI에서 압축 해제 또는
7z x monitoring-app.zip
```

---

## 백엔드 설정

### 1. 프로젝트 디렉토리로 이동

```bash
cd /path/to/monitoring-app/backend
```

### 2. Python 가상환경 생성

```bash
# Windows
python -m venv venv

# Linux/Mac
python3 -m venv venv
```

### 3. 가상환경 활성화

```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

### 4. 의존성 패키지 설치

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

설치 중 오류가 발생하면:
```bash
# Windows에서 pyodbc 설치 오류 시
# Microsoft ODBC Driver 17 for SQL Server 설치 필요
# https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server

# Linux에서 pyodbc 설치 오류 시
sudo apt install unixodbc-dev
```

### 5. 환경변수 설정

백엔드 폴더에 `.env` 파일을 생성합니다:

```bash
# Windows
notepad .env

# Linux/Mac
nano .env
```

다음 내용을 입력하고 **실제 환경에 맞게 수정**하세요:

```ini
# ===================================
# 데이터베이스 설정
# ===================================
# 사용할 DB 타입 선택: databricks 또는 mssql
DB_TYPE=databricks

# --- Databricks 설정 (DB_TYPE=databricks인 경우) ---
DATABRICKS_SERVER_HOSTNAME=your-workspace.cloud.databricks.com
DATABRICKS_HTTP_PATH=/sql/1.0/warehouses/your-warehouse-id
DATABRICKS_ACCESS_TOKEN=dapi***

# --- MS SQL Server 설정 (DB_TYPE=mssql인 경우) ---
MSSQL_SERVER=your-server-address
MSSQL_DATABASE=your-database-name
MSSQL_UID=your-username
MSSQL_PWD=your-password

# ===================================
# JWT 인증 설정
# ===================================
# 보안을 위해 아래 명령으로 안전한 키 생성:
# openssl rand -hex 32
JWT_SECRET_KEY=your-secure-random-secret-key-here
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# ===================================
# 알람 설정
# ===================================
ALERT_WINDOW_SIZE_MIN=60
ALERT_THRESHOLD=5
ALERT_COLOR=RED

# ===================================
# 이메일 발송 설정 (회원가입 시 사용)
# ===================================
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your-email@gmail.com
# SMTP_PASSWORD=your-app-password
# SMTP_FROM_EMAIL=noreply@hanwha.com
# SMTP_FROM_NAME=모니터링 시스템
```

**중요:** JWT_SECRET_KEY는 반드시 안전한 랜덤 문자열로 생성하세요:
```bash
# OpenSSL로 안전한 키 생성
openssl rand -hex 32
```

### 6. 사용자 데이터베이스 초기화 (선택)

기존 사용자 계정을 새로 생성하려면:
```bash
python scripts/init_fresh_db.py
```

이렇게 하면 기본 관리자 계정이 생성됩니다:
- **이메일**: admin@hanwha.com
- **비밀번호**: password123

**프로덕션 환경에서는 반드시 비밀번호를 변경하세요!**

### 7. 연결 테스트

```bash
# 가상환경이 활성화된 상태에서
python -c "from app.database.connection import get_db_instance; db = get_db_instance(); print('DB 연결 성공!')"
```

---

## 프론트엔드 설정

### 1. 프론트엔드 디렉토리로 이동

```bash
cd /path/to/monitoring-app/frontend
```

### 2. 의존성 패키지 설치

```bash
npm install
```

설치 시간이 다소 걸릴 수 있습니다 (5-10분).

### 3. 환경변수 설정 (선택사항)

API 주소를 변경하려면 `.env` 파일을 생성:

```bash
# Windows
notepad .env

# Linux/Mac
nano .env
```

내용:
```ini
# 백엔드 API URL (프록시를 사용하지 않는 경우)
VITE_API_URL=http://your-server-ip:8000/api
```

**참고:** 기본적으로 Vite 프록시 설정(`vite.config.js`)이 `/api`를 `http://localhost:8000`으로 전달합니다.

### 4. 프로덕션 빌드 (프로덕션 환경)

```bash
npm run build
```

빌드가 완료되면 `dist/` 폴더에 정적 파일이 생성됩니다.

---

## Nginx 설정 (선택)

프로덕션 환경에서는 Nginx를 사용하여 프론트엔드를 서빙하고 백엔드를 프록시하는 것이 권장됩니다.

### 1. Nginx 설정 파일 생성

#### Windows:
```
C:\nginx-1.29.4\conf\nginx.conf
```

#### Linux/Mac:
```bash
sudo nano /etc/nginx/sites-available/monitoring-app
```

### 2. 설정 내용

```nginx
server {
    listen 80;
    server_name your-server-ip-or-domain;

    # 프론트엔드 정적 파일 서빙
    root /path/to/monitoring-app/frontend/dist;
    index index.html;

    # React Router를 위한 SPA 설정
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 백엔드 API 프록시
    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 백엔드 API 문서
    location /docs {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 정적 파일 캐싱
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**경로 수정:**
- `your-server-ip-or-domain`: 실제 서버 IP 또는 도메인으로 변경
- `/path/to/monitoring-app`: 실제 프로젝트 경로로 변경

### 3. Nginx 활성화 (Linux)

```bash
# 심볼릭 링크 생성
sudo ln -s /etc/nginx/sites-available/monitoring-app /etc/nginx/sites-enabled/

# 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx
```

### 4. Nginx 실행 (Windows)

```cmd
cd C:\nginx-1.29.4
start nginx
```

---

## 서비스 실행

### 개발 환경

#### 백엔드 실행 (터미널 1):
```bash
cd /path/to/monitoring-app/backend
# 가상환경 활성화
# Windows: venv\Scripts\activate
# Linux/Mac: source venv/bin/activate

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 프론트엔드 실행 (터미널 2):
```bash
cd /path/to/monitoring-app/frontend
npm run dev
```

접속 주소:
- 프론트엔드: http://localhost:3000
- 백엔드 API 문서: http://localhost:8000/docs

### 프로덕션 환경

#### 백엔드 실행:
```bash
cd /path/to/monitoring-app/backend
source venv/bin/activate  # Windows: venv\Scripts\activate

# Gunicorn 사용 (Linux, 권장)
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --daemon

# 또는 Uvicorn 직접 사용
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### Nginx 실행:
```bash
# Linux
sudo systemctl start nginx
sudo systemctl enable nginx  # 부팅 시 자동 시작

# Windows
cd C:\nginx-1.29.4
start nginx
```

접속 주소:
- 메인 애플리케이션: http://your-server-ip

---

## 자동 시작 설정

### Linux (systemd 서비스)

#### 1. 백엔드 서비스 파일 생성

```bash
sudo nano /etc/systemd/system/monitoring-backend.service
```

내용:
```ini
[Unit]
Description=Monitoring App Backend (FastAPI)
After=network.target

[Service]
Type=notify
User=your-username
Group=your-username
WorkingDirectory=/path/to/monitoring-app/backend
Environment="PATH=/path/to/monitoring-app/backend/venv/bin"
ExecStart=/path/to/monitoring-app/backend/venv/bin/gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

#### 2. 서비스 활성화 및 시작

```bash
sudo systemctl daemon-reload
sudo systemctl enable monitoring-backend
sudo systemctl start monitoring-backend

# 상태 확인
sudo systemctl status monitoring-backend
```

### Windows (Task Scheduler 또는 NSSM)

#### 옵션 1: 배치 스크립트 사용

기존 `start-services.bat` 파일을 수정하여 사용:

```batch
@echo off
chcp 65001
echo Starting Monitoring App Services
echo ====================================

:: FastAPI Backend
start "FastAPI Backend" cmd /k "cd /d C:\path\to\monitoring-app\backend && venv\Scripts\activate.bat && uvicorn app.main:app --host 0.0.0.0 --port 8000"

timeout /t 3

:: Nginx (프로덕션 환경)
cd C:\nginx-1.29.4
start nginx

echo All services started!
pause
```

#### 옵션 2: NSSM으로 Windows 서비스 등록

1. NSSM 다운로드: https://nssm.cc/download
2. 관리자 권한으로 명령 프롬프트 실행:

```cmd
nssm install MonitoringBackend "C:\path\to\monitoring-app\backend\venv\Scripts\python.exe" "-m uvicorn app.main:app --host 0.0.0.0 --port 8000"
nssm set MonitoringBackend AppDirectory "C:\path\to\monitoring-app\backend"
nssm start MonitoringBackend
```

---

## 확인 및 테스트

### 1. 백엔드 연결 확인

```bash
curl http://localhost:8000/api/health
```

예상 응답:
```json
{
  "status": "ok",
  "database": "connected"
}
```

### 2. 프론트엔드 접속 확인

브라우저에서 접속:
- 개발 환경: http://localhost:3000
- 프로덕션 환경: http://your-server-ip

### 3. 로그인 테스트

기본 관리자 계정으로 로그인:
- **이메일**: admin@hanwha.com
- **비밀번호**: password123

### 4. 대시보드 데이터 확인

로그인 후 "2-1호기" 또는 "1호기" 메뉴에서 데이터가 정상적으로 표시되는지 확인합니다.

### 5. 로그 확인

#### 백엔드 로그:
```bash
# Linux (systemd 서비스인 경우)
sudo journalctl -u monitoring-backend -f

# 또는 실행 중인 터미널에서 직접 확인
```

#### Nginx 로그:
```bash
# Linux
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log

# Windows
type C:\nginx-1.29.4\logs\error.log
```

---

## 문제 해결

### 1. 백엔드가 시작되지 않음

**증상:** `uvicorn` 실행 시 오류 발생

**해결 방법:**
```bash
# 가상환경이 활성화되었는지 확인
which python  # Linux/Mac
where python  # Windows

# 의존성 재설치
pip install --force-reinstall -r requirements.txt

# .env 파일 존재 및 내용 확인
cat .env  # Linux/Mac
type .env  # Windows
```

### 2. 데이터베이스 연결 실패

**증상:** `Failed to connect to database` 오류

**해결 방법:**
- `.env` 파일의 DB_TYPE 확인 (`databricks` 또는 `mssql`)
- Databricks 사용 시:
  - HOSTNAME, HTTP_PATH, ACCESS_TOKEN 확인
  - 토큰 만료 여부 확인
  - 네트워크 방화벽에서 Databricks 도메인 허용
- MSSQL 사용 시:
  - 서버 주소, 데이터베이스명, 계정 정보 확인
  - SQL Server 서비스 실행 상태 확인
  - 방화벽에서 1433 포트 개방 확인

### 3. 프론트엔드에서 API 호출 실패

**증상:** "Network Error" 또는 CORS 오류

**해결 방법:**
```bash
# 백엔드가 실행 중인지 확인
curl http://localhost:8000/api/health

# vite.config.js의 프록시 설정 확인
# backend/app/main.py의 CORS 설정 확인
```

`app/main.py`의 CORS 설정:
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://your-server-ip"],  # 프로덕션 도메인 추가
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### 4. Nginx에서 502 Bad Gateway 오류

**증상:** Nginx 접속 시 502 오류

**해결 방법:**
```bash
# 백엔드가 실행 중인지 확인
ps aux | grep uvicorn  # Linux
netstat -ano | findstr :8000  # Windows

# Nginx 설정 테스트
sudo nginx -t

# Nginx 에러 로그 확인
tail -f /var/log/nginx/error.log

# 백엔드 재시작
sudo systemctl restart monitoring-backend
```

### 5. 빌드된 프론트엔드가 빈 화면

**증상:** `npm run build` 후 Nginx로 서빙 시 빈 화면

**해결 방법:**
```bash
# 브라우저 콘솔에서 에러 확인 (F12)
# 보통 JS/CSS 경로 문제

# vite.config.js에 base 설정 추가
export default defineConfig({
  base: '/',  // 또는 배포 경로에 맞게 수정
  // ...
})

# 재빌드
npm run build
```

### 6. 포트가 이미 사용 중

**증상:** `Address already in use` 오류

**해결 방법:**
```bash
# 포트 사용 중인 프로세스 확인
# Linux
sudo lsof -i :8000
sudo kill -9 <PID>

# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

---

## 추가 참고 자료

- [SETUP.md](./SETUP.md) - 상세 설치 가이드
- [README.md](./README.md) - 프로젝트 개요 및 기능
- [JWT_AUTHENTICATION.md](./JWT_AUTHENTICATION.md) - 인증 시스템 설명
- FastAPI 문서: https://fastapi.tiangolo.com/
- React 문서: https://react.dev/
- Nginx 문서: http://nginx.org/en/docs/

---

## 보안 체크리스트

배포 전 다음 사항을 확인하세요:

- [ ] `.env` 파일의 `JWT_SECRET_KEY`를 안전한 랜덤 문자열로 변경
- [ ] 기본 관리자 계정 비밀번호 변경
- [ ] `.env` 파일이 Git에 커밋되지 않도록 `.gitignore` 확인
- [ ] CORS 설정에서 프로덕션 도메인만 허용
- [ ] 방화벽 설정 (필요한 포트만 개방)
- [ ] HTTPS 설정 (SSL 인증서 적용 권장)
- [ ] 데이터베이스 접근 권한 최소화
- [ ] 백엔드 로그에 민감한 정보가 노출되지 않는지 확인

---

## 문의 및 지원

배포 중 문제가 발생하면 다음 정보를 포함하여 문의하세요:

- 운영체제 및 버전
- Python 및 Node.js 버전
- 에러 메시지 전문
- 관련 로그 파일
- `.env` 파일 내용 (민감한 정보는 마스킹)

---

**마지막 업데이트:** 2026-02-02
