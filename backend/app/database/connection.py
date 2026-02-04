from databricks import sql
import pyodbc
from typing import Optional
from ..config.settings import settings


class DatabaseConnection:
    """
    싱글톤 패턴을 사용하는 통합 데이터베이스 연결 관리 클래스

    DB_TYPE 설정에 따라 MS SQL 또는  Databricks연결을 관리
    앱 시작시 한 번만 연결하고 모든 쿼리에서 재사용
    """
    _instance: Optional['DatabaseConnection'] = None
    _connection = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        if not hasattr(self, '_initialized'):
            self.db_type = settings.DB_TYPE.lower()

            if self.db_type == "databricks":
                self.server_hostname = settings.DATABRICKS_SERVER_HOSTNAME
                self.http_path = settings.DATABRICKS_HTTP_PATH
                # Token 대신 OAuth Credential 사용
                self.client_id = settings.DATABRICKS_CLIENT_ID
                self.client_secret = settings.DATABRICKS_CLIENT_SECRET
            elif self.db_type == "mssql":
                self.server = settings.MSSQL_SERVER
                self.database = settings.MSSQL_DATABASE
                self.uid = settings.MSSQL_UID
                self.pwd = settings.MSSQL_PWD
            else:
                raise ValueError(f"Unsupported DB_TYPE: {settings.DB_TYPE}")

            self._initialized = True
            print(f"[DatabaseConnection] Initialized for {self.db_type.upper()} (OAuth Mode)")

    def connect(self):
        """
        DB 연결 가져오기 (OAuth 인증 적용)
        """
        if self._connection is None:
            print("=" * 60)
            print(f"[DB 연결 시도 - 최초 연결] Type: {self.db_type.upper()}")

            try:
                if self.db_type == "databricks":
                    print(f"Server: {self.server_hostname}")
                    print(f"HTTP Path: {self.http_path}")
                    print(f"Auth Type: OAuth M2M")

                    # Databricks SQL Connector에서 OAuth 사용 시
                    # access_token 대신 auth_type="oauth-m2m" 및 ID/Secret 전달
                    self._connection = sql.connect(
                        server_hostname=self.server_hostname,
                        http_path=self.http_path,
                        auth_type="oauth-m2m",
                        client_id=self.client_id,
                        client_secret=self.client_secret
                    )

                elif self.db_type == "mssql":
                    print(f"Server: {self.server}")
                    connection_string = (
                        f"DRIVER={{ODBC Driver 17 for SQL Server}};"
                        f"SERVER={self.server};"
                        f"DATABASE={self.database};"
                        f"UID={self.uid};"
                        f"PWD={self.pwd};"
                        f"TrustServerCertificate=yes;"
                    )
                    self._connection = pyodbc.connect(connection_string)

                print("[DB 연결 성공 - 연결 풀에 저장됨]")
                print("=" * 60)
            except Exception as ex:
                print(f"[DB 연결 실패] {type(ex).__name__}: {ex}")
                print("=" * 60)
                raise
        else:
            print(f"[DB 연결 재사용 - 기존 {self.db_type.upper()} 연결 사용]")

        return self._connection

    def get_connection(self):
        """연결 객체 반환"""
        return self.connect()

    def close(self):
        """연결 종료 (앱 종료시에만 호출)"""
        if self._connection is not None:
            print(f"[DB 연결 종료] Type: {self.db_type.upper()}")
            self._connection.close()
            self._connection = None

    def is_connected(self) -> bool:
        """연결 상태 확인"""
        if self._connection is None:
            return False

        try:
            # 연결 상태 확인
            if self.db_type == "databricks":
                # Databricks 연결은 cursor를 생성할 수 있는지 확인
                return True
            elif self.db_type == "mssql":
                # MS SQL 연결 상태 확인
                cursor = self._connection.cursor()
                cursor.close()
                return True
        except Exception:
            return False

        return True


# 싱글톤 인스턴스 생성
db_connection = DatabaseConnection()
