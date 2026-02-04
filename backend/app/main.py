import warnings
import logging

# bcrypt/passlib 경고 억제
warnings.filterwarnings("ignore", message=".*trapped.*")
warnings.filterwarnings("ignore", category=UserWarning, module="passlib")
logging.getLogger("passlib").setLevel(logging.ERROR)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from .api import router
from .api.auth_routes import router as auth_router
from .api.user_routes import router as user_router
from .config.settings import settings
from .database.connection import db_connection


@asynccontextmanager
async def lifespan(app: FastAPI):
    """앱 시작/종료 시 실행되는 라이프사이클 이벤트"""
    # 앱 시작시 DB 연결 초기화
    print("\n" + "=" * 60)
    print("[앱 시작] DB 연결 초기화 중...")
    print("=" * 60)
    try:
        db_connection.connect()
        print("[앱 시작] DB 연결 초기화 완료")
    except Exception as ex:
        print(f"[앱 시작 경고] DB 연결 실패: {ex}")
        print("쿼리 실행시 재시도됩니다.")

    yield

    # 앱 종료시 DB 연결 종료
    print("\n" + "=" * 60)
    print("[앱 종료] DB 연결 종료 중...")
    db_connection.close()
    print("[앱 종료] 완료")
    print("=" * 60)


app = FastAPI(
    title="전자뇌관 모니터링 API",
    description="전자뇌관 2-1호기 불량현황 모니터링 시스템 API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 프로덕션에서는 특정 도메인으로 제한
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API 라우터 등록
app.include_router(auth_router, prefix="/api/auth", tags=["authentication"])
app.include_router(user_router, prefix="/api/users", tags=["user-management"])
app.include_router(router, prefix="/api", tags=["monitoring"])


@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "전자뇌관 모니터링 API",
        "version": "1.0.0",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
