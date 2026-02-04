from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings"""

    # Database type: databricks or mssql
    DB_TYPE: str = "databricks"

    # Databricks settings
    DATABRICKS_SERVER_HOSTNAME: str = ""
    DATABRICKS_HTTP_PATH: str = ""
    
    # 새로운 OAuth 필드 
    DATABRICKS_CLIENT_ID: str = ""
    DATABRICKS_CLIENT_SECRET: str = ""

    # MS SQL settings
    MSSQL_SERVER: str = ""
    MSSQL_DATABASE: str = ""
    MSSQL_UID: str = ""
    MSSQL_PWD: str = ""

    # Alert settings
    ALERT_WINDOW_SIZE_MIN: int = 60
    ALERT_THRESHOLD: int = 5
    ALERT_COLOR: str = "RED"

    # JWT Authentication settings
    JWT_SECRET_KEY: str = "your-secret-key-here-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Email settings (Hanwha Mail API)
    EMAIL_ENABLED: bool = False  # True로 설정 시 실제 이메일 발송
    EMAIL_API_URL: str = "https://aida.hanwhacorp.co.kr/api/etc/sendemail"
    EMAIL_API_TOKEN: str = ""
    MAIL_SENDER: str = "kshan@hanwha.com"
    MAIL_IMPORTANT: str = "N"  # 중요도 (Y/N)

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:3000"

    # Color settings
    GROUP_1_COLOR: str = "#FB8E00"  # PCB 조립
    GROUP_2_COLOR: str = "#FDD835"  # 각선 권취
    GROUP_3_COLOR: str = "#43A047"  # 각선 조립
    GROUP_4_COLOR: str = "white"    # 공통
    GROUP_5_COLOR: str = "#0047AB"  # 뇌관 조립
    GROUP_6_COLOR: str = "#B304B9"  # 수함 포장
    DEFAULT_COLOR: str = "white"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
