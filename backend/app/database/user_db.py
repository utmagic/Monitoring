"""
SQLite 사용자 데이터베이스 관리
"""
import sqlite3
from pathlib import Path
from datetime import datetime
from typing import Optional, List, Dict
import secrets
import string
import warnings
from ..utils.crypto import encrypt_email, decrypt_email

# bcrypt 경고 무시
warnings.filterwarnings("ignore", message=".*trapped.*")

# 데이터베이스 파일 경로
DB_PATH = Path(__file__).parent.parent.parent / "users.db"


def get_connection():
    """SQLite 데이터베이스 연결"""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row  # 결과를 딕셔너리처럼 사용
    return conn


def init_db():
    """데이터베이스 초기화 및 테이블 생성"""
    conn = get_connection()
    cursor = conn.cursor()

    # 사용자 테이블 생성
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            department TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            is_active BOOLEAN NOT NULL DEFAULT 0,
            must_change_password BOOLEAN NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 기본 관리자 계정 생성 (이미 존재하지 않으면)
    # Fernet은 매번 다른 암호문을 생성하므로, 모든 이메일을 복호화하여 확인
    cursor.execute("SELECT email FROM users")
    existing_emails = []
    for row in cursor.fetchall():
        try:
            decrypted = decrypt_email(row[0])
            existing_emails.append(decrypted)
        except:
            pass

    if "admin@hanwha.com" not in existing_emails:
        from passlib.context import CryptContext
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        hashed_password = pwd_context.hash("admin123!")
        admin_encrypted_email = encrypt_email("admin@hanwha.com")

        cursor.execute("""
            INSERT INTO users (name, department, email, hashed_password, role, is_active, must_change_password)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, ("시스템관리자", "IT팀", admin_encrypted_email, hashed_password, "admin", 1, 0))

    # 기본 일반 사용자 계정 생성 (이미 존재하지 않으면)
    if "user@hanwha.com" not in existing_emails:
        from passlib.context import CryptContext
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        hashed_password = pwd_context.hash("user123!")
        user_encrypted_email = encrypt_email("user@hanwha.com")

        cursor.execute("""
            INSERT INTO users (name, department, email, hashed_password, role, is_active, must_change_password)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, ("테스트사용자", "생산팀", user_encrypted_email, hashed_password, "user", 1, 0))

    conn.commit()
    conn.close()

    print(f"✅ 사용자 데이터베이스 초기화 완료: {DB_PATH}")


def generate_random_password(length: int = 12) -> str:
    """랜덤 비밀번호 생성"""
    # 대문자, 소문자, 숫자, 특수문자 포함
    characters = string.ascii_letters + string.digits + "!@#$%^&*"
    password = ''.join(secrets.choice(characters) for _ in range(length))
    return password


class UserDatabase:
    """사용자 데이터베이스 관리 클래스"""

    @staticmethod
    def create_user(name: str, department: str, email: str, hashed_password: str,
                    role: str = "user", is_active: bool = False, must_change_password: bool = True) -> int:
        """사용자 생성"""
        conn = get_connection()
        cursor = conn.cursor()

        # 이메일 암호화
        encrypted_email = encrypt_email(email)

        cursor.execute("""
            INSERT INTO users (name, department, email, hashed_password, role, is_active, must_change_password)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (name, department, encrypted_email, hashed_password, role, is_active, must_change_password))

        user_id = cursor.lastrowid
        conn.commit()
        conn.close()

        return user_id

    @staticmethod
    def get_user_by_email(email: str) -> Optional[Dict]:
        """이메일로 사용자 조회"""
        conn = get_connection()
        cursor = conn.cursor()

        # Fernet은 매번 다른 암호문을 생성하므로, 모든 사용자를 가져와서 복호화 후 비교
        cursor.execute("SELECT * FROM users")
        rows = cursor.fetchall()
        conn.close()

        for row in rows:
            user_dict = dict(row)
            decrypted_email = decrypt_email(user_dict['email'])
            if decrypted_email == email:
                # 이메일 복호화
                user_dict['email'] = decrypted_email
                return user_dict
        return None

    @staticmethod
    def get_user_by_id(user_id: int) -> Optional[Dict]:
        """ID로 사용자 조회"""
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        row = cursor.fetchone()
        conn.close()

        if row:
            user_dict = dict(row)
            # 이메일 복호화
            user_dict['email'] = decrypt_email(user_dict['email'])
            return user_dict
        return None

    @staticmethod
    def get_all_users() -> List[Dict]:
        """모든 사용자 조회"""
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM users ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()

        # 이메일 복호화
        users = []
        for row in rows:
            user_dict = dict(row)
            user_dict['email'] = decrypt_email(user_dict['email'])
            users.append(user_dict)
        return users

    @staticmethod
    def get_pending_users() -> List[Dict]:
        """승인 대기 중인 사용자 조회"""
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM users WHERE is_active = 0 ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()

        # 이메일 복호화
        users = []
        for row in rows:
            user_dict = dict(row)
            user_dict['email'] = decrypt_email(user_dict['email'])
            users.append(user_dict)
        return users

    @staticmethod
    def update_user(user_id: int, **kwargs) -> bool:
        """사용자 정보 업데이트"""
        allowed_fields = ['name', 'department', 'email', 'hashed_password', 'role', 'is_active', 'must_change_password']
        updates = {k: v for k, v in kwargs.items() if k in allowed_fields}

        if not updates:
            return False

        # 이메일이 업데이트되는 경우 암호화
        if 'email' in updates:
            updates['email'] = encrypt_email(updates['email'])

        # updated_at 자동 갱신
        updates['updated_at'] = datetime.now().isoformat()

        conn = get_connection()
        cursor = conn.cursor()

        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        values = list(updates.values()) + [user_id]

        cursor.execute(f"UPDATE users SET {set_clause} WHERE id = ?", values)
        conn.commit()
        affected = cursor.rowcount
        conn.close()

        return affected > 0

    @staticmethod
    def delete_user(user_id: int) -> bool:
        """사용자 삭제"""
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()
        affected = cursor.rowcount
        conn.close()

        return affected > 0

    @staticmethod
    def activate_user(user_id: int) -> bool:
        """사용자 활성화"""
        return UserDatabase.update_user(user_id, is_active=True)

    @staticmethod
    def deactivate_user(user_id: int) -> bool:
        """사용자 비활성화"""
        return UserDatabase.update_user(user_id, is_active=False)


# 앱 시작 시 데이터베이스 초기화
init_db()
