# main.py
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse

import veo
from remove_bg import start_worker


@asynccontextmanager
async def lifespan(app: FastAPI):
    """서버 시작 시 워커 프로세스에서 RVM 모델을 미리 로드한다."""
    print("[Startup] Initializing RVM worker process...")
    start_worker()  # 워커 프로세스 시작 및 모델 로드
    print("[Startup] RVM worker ready!")
    yield


app = FastAPI(lifespan=lifespan)

VIDEO_DIR = Path(__file__).resolve().parent / "video"


def cleanup_temp_file(path: str):
    """임시 파일만 정리 (video 폴더 저장본은 보존)"""
    try:
        abs_path = Path(path).resolve()
        video_dir = VIDEO_DIR.resolve()
        if str(abs_path).startswith(str(video_dir)):
            # 저장본은 삭제하지 않는다.
            return

        if abs_path.exists():
            abs_path.unlink()
            print(f"Deleted temp file: {abs_path}")
    except Exception as e:
        print(f"Error cleaning up file {path}: {e}")


@app.post("/video", summary="Generate Video from Image (multipart/form-data)")
def generate_video_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    prompt: str = Form(...),
):
    try:
        file_bytes = file.file.read()
    except Exception:
        raise HTTPException(status_code=400, detail="파일을 읽을 수 없습니다.")

    try:
        temp_video_path = veo.generate_and_download_video(
            raw_image_bytes=file_bytes,
            prompt_text=prompt,
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except veo.VeoQuotaExceededError as qe:
        raise HTTPException(status_code=429, detail=str(qe))
    except veo.VeoContentFilterError as cfe:
        raise HTTPException(status_code=422, detail=str(cfe))
    except veo.VeoGenerationError as ge:
        print(f"Service Error: {ge}")
        raise HTTPException(status_code=500, detail="영상 생성 서비스 처리 중 오류가 발생했습니다.")
    except Exception as e:
        print(f"Unhandled Error: {e}")
        raise HTTPException(status_code=500, detail="알 수 없는 서버 오류가 발생했습니다.")

    background_tasks.add_task(cleanup_temp_file, temp_video_path)

    return FileResponse(
        path=temp_video_path,
        media_type="video/mp4",
        filename="generated_result.mp4",
    )
