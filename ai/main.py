# main.py
from contextlib import asynccontextmanager

from fastapi import FastAPI

from remove_bg import start_worker
from app.video_router import router as video_router

app = FastAPI()

# 라우터 등록
app.include_router(video_router)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """서버 시작 시 워커 프로세스에서 RVM 모델을 미리 로드한다."""
    print("[Startup] Initializing RVM worker process...")
    start_worker()  # 워커 프로세스 시작 및 모델 로드
    print("[Startup] RVM worker ready!")
    yield


app.router.lifespan_context = lifespan
