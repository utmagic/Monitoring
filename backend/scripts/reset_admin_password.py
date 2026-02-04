"""
Admin password reset script
"""
import sqlite3
from pathlib import Path

# Database path
DB_PATH = Path(__file__).parent / "users.db"

print("=== Admin Password Reset ===\n")

try:
    # bcrypt hash for password: admin123!
    new_hash = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMeshKXvPFBHMU0bYtqxDmxeWC"

    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()

    # Check current admin info
    cursor.execute("SELECT id, name, email, role, is_active FROM users WHERE email = ?", ("admin@hanwha.com",))
    admin = cursor.fetchone()

    if admin:
        print(f"[OK] Admin account found:")
        print(f"   ID: {admin[0]}")
        print(f"   Name: {admin[1]}")
        print(f"   Email: {admin[2]}")
        print(f"   Role: {admin[3]}")
        print(f"   Active: {admin[4]}")

        # Update password
        cursor.execute(
            "UPDATE users SET hashed_password = ?, must_change_password = 0 WHERE email = ?",
            (new_hash, "admin@hanwha.com")
        )
        conn.commit()

        print("\n[OK] Password has been reset!")
        print("   New password: admin123!")

    else:
        print("[ERROR] Admin account not found.")

    conn.close()

except Exception as e:
    print(f"[ERROR] Exception occurred: {e}")
