"""
이메일 발송 서비스
"""
import requests
from ..config.settings import settings


def send_email(to_email: str, subject: str, body: str) -> bool:
    """
    이메일 발송 (간단한 방식, 첨부파일 없음)

    Args:
        to_email: 수신자 이메일
        subject: 제목
        body: 본문 (HTML 가능)

    Returns:
        bool: 성공 여부
    """
    url = settings.EMAIL_API_URL
    token = settings.EMAIL_API_TOKEN

    headers = {
        "Token": token,
        "Content-Type": "application/json"
    }

    payload = {
        "senderemail": settings.MAIL_SENDER,
        "subject": subject,
        "mailbody": body,
        "important": settings.MAIL_IMPORTANT,
        "to": [to_email],
        "cc": [],
        "bcc": []
    }

    try:
        response = requests.post(url, headers=headers, json=payload)

        if response.status_code == 200 and response.json().get("status") == "done":
            return True
        else:
            print(f"Email failed: {response.json()}")
            return False

    except Exception as e:
        print(f"Email error: {e}")
        return False


def send_welcome_email(to_email: str, name: str, temp_password: str) -> bool:
    """가입 승인 완료 이메일"""
    subject = "[전자뇌관 모니터링 시스템] 가입 승인 완료"
    body = f"""
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #10b981;">가입 승인 완료</h2>
    <p>안녕하세요 <strong>{name}</strong>님,</p>
    <p>전자뇌관 모니터링 시스템 가입이 승인되었습니다.</p>

    <div style="background-color: #f0fdf4; padding: 15px; margin: 20px 0;">
        <p><strong>로그인 ID:</strong> {to_email}</p>
        <p><strong>임시 비밀번호:</strong> <span style="color: #dc2626; font-family: monospace;">{temp_password}</span></p>
    </div>

    <div style="background-color: #fef3c7; padding: 15px; margin: 20px 0;">
        <p style="color: #92400e;">⚠️ 로그인 후 반드시 비밀번호를 변경해주세요.</p>
    </div>

    <p>Login: <a href="{settings.FRONTEND_URL}/login">{settings.FRONTEND_URL}/login</a></p>

    <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
    <p style="font-size: 12px; color: #666;">전자뇌관 모니터링 시스템 자동 알림</p>
</body>
</html>
    """
    return send_email(to_email, subject, body)


def send_password_reset_email(to_email: str, name: str, temp_password: str, by_admin: bool = False) -> bool:
    """비밀번호 초기화 이메일"""
    if by_admin:
        subject = "[전자뇌관 모니터링 시스템] 비밀번호 초기화 (관리자)"
        body = f"""
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #dc2626;">비밀번호 초기화 (관리자 조치)</h2>
    <p>안녕하세요 <strong>{name}</strong>님,</p>
    <p>관리자에 의해 비밀번호가 초기화되었습니다.</p>

    <div style="background-color: #fee2e2; padding: 15px; margin: 20px 0;">
        <p><strong>로그인 ID:</strong> {to_email}</p>
        <p><strong>임시 비밀번호:</strong> <span style="color: #dc2626; font-family: monospace; font-size: 16px; font-weight: bold;">{temp_password}</span></p>
    </div>

    <div style="background-color: #fef3c7; padding: 15px; margin: 20px 0;">
        <p style="color: #92400e;">🔐 이 비밀번호는 일회성입니다.</p>
        <p style="color: #92400e;">🔑 로그인 즉시 새로운 비밀번호로 변경해주세요.</p>
    </div>

    <p style="color: #666;">본인이 요청하지 않은 경우, 관리자에게 즉시 문의하시기 바랍니다.</p>
    <p>Login: <a href="{settings.FRONTEND_URL}/login">{settings.FRONTEND_URL}/login</a></p>

    <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
    <p style="font-size: 12px; color: #666;">전자뇌관 모니터링 시스템 자동 알림</p>
</body>
</html>
        """
    else:
        subject = "[전자뇌관 모니터링 시스템] 비밀번호 초기화"
        body = f"""
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #f59e0b;">비밀번호 초기화</h2>
    <p>안녕하세요 <strong>{name}</strong>님,</p>
    <p>비밀번호 초기화 요청에 따라 임시 비밀번호를 발급했습니다.</p>

    <div style="background-color: #fef3c7; padding: 15px; margin: 20px 0;">
        <p><strong>로그인 ID:</strong> {to_email}</p>
        <p><strong>임시 비밀번호:</strong> <span style="color: #dc2626; font-family: monospace; font-size: 16px;">{temp_password}</span></p>
    </div>

    <div style="background-color: #fee2e2; padding: 15px; margin: 20px 0;">
        <p style="color: #991b1b;">🔒 로그인 후 반드시 비밀번호를 변경해주세요.</p>
    </div>

    <p style="color: #666;">본인이 요청하지 않은 경우, 관리자에게 즉시 문의하시기 바랍니다.</p>
    <p>Login: <a href="{settings.FRONTEND_URL}/login">{settings.FRONTEND_URL}/login</a></p>

    <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
    <p style="font-size: 12px; color: #666;">전자뇌관 모니터링 시스템 자동 알림</p>
</body>
</html>
        """
    return send_email(to_email, subject, body)


def send_registration_request_email(admin_email: str, user_name: str, user_email: str, department: str) -> bool:
    """신규 가입 승인 요청 이메일 (관리자에게)"""
    subject = "[전자뇌관 모니터링 시스템] 신규 가입 승인 요청"
    body = f"""
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #2563eb;">신규 가입 승인 요청</h2>
    <p>새로운 사용자의 가입 승인 요청이 있습니다.</p>

    <div style="background-color: #f5f5f5; padding: 15px; margin: 20px 0;">
        <p><strong>이름:</strong> {user_name}</p>
        <p><strong>이메일:</strong> {user_email}</p>
        <p><strong>부서:</strong> {department}</p>
    </div>

    <p>관리자 페이지에서 승인 처리를 진행해주세요.</p>
    <p>Settings URL: <a href="{settings.FRONTEND_URL}/settings">{settings.FRONTEND_URL}/settings</a></p>

    <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
    <p style="font-size: 12px; color: #666;">전자뇌관 모니터링 시스템 자동 알림</p>
</body>
</html>
    """
    return send_email(admin_email, subject, body)
