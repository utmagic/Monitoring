"""
이메일 암호화 유틸리티
"""
from cryptography.fernet import Fernet
import os
from pathlib import Path

# 암호화 키 파일 경로
KEY_FILE = Path(__file__).parent.parent.parent / ".encryption_key"


def get_or_create_key() -> bytes:
    """
    암호화 키를 가져오거나 생성

    Returns:
        bytes: 암호화 키
    """
    if KEY_FILE.exists():
        with open(KEY_FILE, "rb") as f:
            return f.read()
    else:
        # 새로운 키 생성
        key = Fernet.generate_key()
        with open(KEY_FILE, "wb") as f:
            f.write(key)
        print(f"✅ 새로운 암호화 키 생성: {KEY_FILE}")
        return key


# 암호화 키 로드
ENCRYPTION_KEY = get_or_create_key()
cipher = Fernet(ENCRYPTION_KEY)


def encrypt_email(email: str) -> str:
    """
    이메일 암호화

    Args:
        email: 평문 이메일

    Returns:
        str: 암호화된 이메일 (base64 인코딩)
    """
    if not email:
        return ""

    encrypted = cipher.encrypt(email.encode())
    return encrypted.decode()


def decrypt_email(encrypted_email: str) -> str:
    """
    이메일 복호화

    Args:
        encrypted_email: 암호화된 이메일

    Returns:
        str: 복호화된 이메일
    """
    if not encrypted_email:
        return ""

    try:
        decrypted = cipher.decrypt(encrypted_email.encode())
        return decrypted.decode()
    except Exception as e:
        print(f"⚠️ 이메일 복호화 실패: {e}")
        return ""
