"""
Complete database reset and initialization
"""
import sqlite3
import os
import sys
from pathlib import Path

# 프로젝트 루트를 sys.path에 추가
sys.path.insert(0, str(Path(__file__).parent))

from app.utils.crypto import encrypt_email, decrypt_email

# Database path
DB_PATH = Path(__file__).parent / "users.db"

print("=== Database Complete Reset ===\n")

# Step 1: Backup and remove existing database
if DB_PATH.exists():
    backup_path = DB_PATH.with_suffix('.db.backup')
    if backup_path.exists():
        os.remove(backup_path)
    os.rename(DB_PATH, backup_path)
    print(f"[OK] Backed up existing database to: {backup_path}")
else:
    print("[INFO] No existing database found")

# Step 2: Create new database
print("\n[INFO] Creating new database...")

conn = sqlite3.connect(str(DB_PATH))
cursor = conn.cursor()

# Create users table
cursor.execute("""
    CREATE TABLE users (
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

print("[OK] Users table created")

# Step 3: Insert admin user with bcrypt hash
# Password: admin123!
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

admin_email = "admin@hanwha.com"
admin_password = "admin123!"
admin_hash = pwd_context.hash(admin_password)
encrypted_admin_email = encrypt_email(admin_email)

cursor.execute("""
    INSERT INTO users (name, department, email, hashed_password, role, is_active, must_change_password)
    VALUES (?, ?, ?, ?, ?, ?, ?)
""", ("시스템관리자", "IT팀", encrypted_admin_email, admin_hash, "admin", 1, 0))

print("[OK] Admin user created")
print(f"    Email: {admin_email} (encrypted)")
print(f"    Password: {admin_password}")
print("    Role: admin")
print("    Active: True")

# Step 4: Insert test user
# Password: user123!
user_email = "user@hanwha.com"
user_password = "user123!"
user_hash = pwd_context.hash(user_password)
encrypted_user_email = encrypt_email(user_email)

cursor.execute("""
    INSERT INTO users (name, department, email, hashed_password, role, is_active, must_change_password)
    VALUES (?, ?, ?, ?, ?, ?, ?)
""", ("테스트사용자", "생산팀", encrypted_user_email, user_hash, "user", 1, 0))

print("\n[OK] Test user created")
print(f"    Email: {user_email} (encrypted)")
print(f"    Password: {user_password}")
print("    Role: user")
print("    Active: True")

conn.commit()
conn.close()

print("\n" + "="*50)
print("[SUCCESS] Database initialization complete!")
print("="*50)

# Verify
print("\n[INFO] Verifying database...")
conn = sqlite3.connect(str(DB_PATH))
cursor = conn.cursor()
cursor.execute("SELECT id, name, email, role, is_active FROM users")
users = cursor.fetchall()

print("\nRegistered users:")
for user in users:
    decrypted_email = decrypt_email(user[2])
    print(f"  ID: {user[0]}, Name: {user[1]}, Email: {decrypted_email}, Role: {user[3]}, Active: {user[4]}")

conn.close()

