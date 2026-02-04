# 데이터베이스 설정 가이드

이 애플리케이션은 **Databricks**와 **MS SQL Server** 두 가지 데이터베이스를 지원합니다.

## 설정 방법

### 1. .env 파일 수정

backend/.env 파일을 열어서 `DB_TYPE`을 설정합니다.

#### Databricks 사용 시:
```env
# Database Type: databricks or mssql
DB_TYPE=databricks

# Databricks Settings
DATABRICKS_SERVER_HOSTNAME=your-databricks-host.cloud.databricks.com
DATABRICKS_HTTP_PATH=/sql/1.0/warehouses/your-warehouse-id
DATABRICKS_ACCESS_TOKEN=your-access-token
```

#### MS SQL Server 사용 시:
```env
# Database Type: databricks or mssql
DB_TYPE=mssql

# MS SQL Settings
MSSQL_SERVER=192.168.1.230
MSSQL_DATABASE=pcc_partition
MSSQL_UID=jms
MSSQL_PWD=jms12jms!
```

### 2. 의존성 설치

#### Databricks 사용 시:
```bash
cd backend
pip install -r requirements.txt
```

#### MS SQL Server 사용 시:
추가로 ODBC Driver 17 for SQL Server가 필요합니다.

**Windows:**
- [Microsoft ODBC Driver 17 for SQL Server](https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server) 다운로드 및 설치

**Linux (Ubuntu/Debian):**
```bash
sudo su
curl https://packages.microsoft.com/keys/microsoft.asc | apt-key add -
curl https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/prod.list > /etc/apt/sources.list.d/mssql-release.list
exit
sudo apt-get update
sudo ACCEPT_EULA=Y apt-get install -y msodbcsql17
```

그 다음 Python 패키지 설치:
```bash
cd backend
pip install -r requirements.txt
```

### 3. 서버 실행

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## SQL 쿼리 파일 구조

SQL 쿼리는 데이터베이스 타입별로 분리되어 있습니다:

```
backend/app/sql_queries/
├── databricks/
│   ├── get_product_recipe_list.sql
│   ├── get_daily_product_data.sql
│   └── get_ng_history.sql
└── mssql/
    ├── get_product_recipe_list.sql
    ├── get_daily_product_data.sql
    └── get_ng_history.sql
```

### 주요 차이점

1. **테이블명**
   - Databricks: `dap_global.bronze_rdb.g_be21_테이블명`
   - MS SQL: `테이블명` (접두사 제거)

2. **컬럼 인용**
   - Databricks: 백틱 사용 \`컬럼명\`
   - MS SQL: 대괄호 사용 [컬럼명]

3. **타입 캐스팅**
   - Databricks: `CAST(x AS string)`
   - MS SQL: `CAST(x AS NVARCHAR)`

## 문제 해결

### MS SQL 연결 오류
```
[DB 연결 실패] Error: ('01000', "[01000] [unixODBC][Driver Manager]Can't open lib 'ODBC Driver 17 for SQL Server'")
```
**해결 방법:** ODBC Driver 17 for SQL Server를 설치하세요.

### 쿼리 파일을 찾을 수 없음
```
FileNotFoundError: Query file not found
```
**해결 방법:**
1. `backend/app/sql_queries/{db_type}/` 폴더가 존재하는지 확인
2. .env 파일의 `DB_TYPE` 값이 올바른지 확인 (databricks 또는 mssql)

### 테이블을 찾을 수 없음 (MS SQL)
```
Invalid object name 'dap_global.bronze_rdb.g_be21_h_st_qrcode_info'
```
**해결 방법:** MS SQL용 쿼리 파일이 사용되고 있는지 확인하세요. `backend/app/sql_queries/mssql/` 폴더의 쿼리는 테이블 접두사가 제거되어 있어야 합니다.

## 개발 참고사항

새로운 SQL 쿼리를 추가할 때:
1. `backend/app/sql_queries/databricks/` 폴더에 Databricks용 쿼리 추가
2. `backend/app/sql_queries/mssql/` 폴더에 MS SQL용 쿼리 추가 (테이블명 수정 필수)
3. `backend/app/services/database_service.py`에서 해당 쿼리를 호출하는 메서드 추가
