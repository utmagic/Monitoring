"""
비밀번호 해시 검증
"""
import sqlite3
from pathlib import Path
from cryptography.fernet import Fernet
from passlib.context import CryptContext

# 설정
DB_PATH = Path(__file__).parent / "users.db"
KEY_FILE = Path(__file__).parent / ".encryption_key"

# 암호화 키 로드
with open(KEY_FILE, "rb") as f:
    key = f.read()

cipher = Fernet(key)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def decrypt_email(encrypted):
    return cipher.decrypt(encrypted.encode()).decode()

print("=== 비밀번호 해시 검증 ===\n")

# 데이터베이스에서 admin 사용자 조회
conn = sqlite3.connect(str(DB_PATH))
conn.row_factory = sqlite3.Row
cursor = conn.cursor()
cursor.execute("SELECT * FROM users")
users = cursor.fetchall()
conn.close()

for user in users:
    user_dict = dict(user)
    decrypted_email = decrypt_email(user_dict['email'])

    if decrypted_email == "admin@hanwha.com":
        print(f"관리자 계정 찾음:")
        print(f"  이메일: {decrypted_email}")
        print(f"  비밀번호 해시: {user_dict['hashed_password']}")

        # 비밀번호 검증
        test_password = "admin123!"
        print(f"\n'{test_password}' 검증 중...")

        try:
            is_valid = pwd_context.verify(test_password, user_dict['hashed_password'])

            if is_valid:
                print("✅ 비밀번호 일치! 로그인이 작동해야 합니다.")
            else:
                print("❌ 비밀번호 불일치!")
                print("\n해결 방법:")
                print("1. 서버를 중지하세요")
                print("2. 다음 명령을 실행하세요:")
                print("   python init_fresh_db.py")
                print("3. 서버를 다시 시작하세요")

                # 올바른 해시 생성
                print("\n참고: 올바른 해시는 다음과 같이 생성됩니다:")
                correct_hash = pwd_context.hash(test_password)
                print(f"  {correct_hash}")

        except Exception as e:
            print(f"❌ 검증 중 에러: {e}")

        break
else:
    print("❌ admin@hanwha.com을 찾을 수 없습니다!")
