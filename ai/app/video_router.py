import os
import sys
import tempfile
import logging
from fastapi import APIRouter, BackgroundTasks

from app.schemas import VideoGenerateRequest
from app import veo3_client, video_splitter, gcp_storage, spring_callback
from app.api_key_manager import get_manager

# 상위 디렉토리의 remove_bg 임포트
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from remove_bg import run_rvm_cutout_in_worker

# 로거 설정
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/ai/videos/generate")
async def generate_video_endpoint(request: VideoGenerateRequest, background_tasks: BackgroundTasks):
    """
    Spring에서 호출하는 영상 생성 엔드포인트.
    백그라운드 태스크를 시작하고 즉시 200을 반환한다.
    """
    logger.info(f"[{request.video_id}] 영상 생성 요청 수신. 백그라운드 처리 시작.")
    background_tasks.add_task(
        process_video,
        video_id=request.video_id,
        prompt=request.prompt,
        image_url=request.image_url
    )
    return {"status": "accepted", "videoId": request.video_id}


async def process_video(video_id: str, prompt: str, image_url: str):
    """
    백그라운드 태스크: 전체 파이프라인 실행.

    파이프라인 순서:
    1. Veo3 영상 생성 (동기 호출, 완료될 때까지 대기)
    2. 3:4 크롭 (9:16 → 720x960)
    3. 배경 제거 (RVM cutout)
    4. ffmpeg로 영상 자르기 (0~4s, 4~8s)
    5. GCP Cloud Storage에 2개 업로드
    6. Spring에 완료 콜백 (path만 전달)

    실패 시:
    - Spring에 FAILED 콜백 호출
    - 임시 파일 정리
    """
    raw_video_path = None
    cropped_path = None
    cutout_path = None
    idle_path = None
    action_path = None

    try:
        # Step 1: Veo3 영상 생성
        logger.info(f"[{video_id}] Step 1: Veo3 영상 생성 시작")
        raw_video_path = veo3_client.generate_video(prompt, image_url, video_id)
        logger.info(f"[{video_id}] Step 1: Veo3 영상 생성 완료: {raw_video_path}")

        # Step 2: 3:4 크롭 (9:16 → 720x960)
        logger.info(f"[{video_id}] Step 2: 3:4 크롭 시작")
        cropped_path = video_splitter.crop_video(raw_video_path, video_id)
        logger.info(f"[{video_id}] Step 2: 3:4 크롭 완료: {cropped_path}")

        # Step 3: 배경 제거 (RVM cutout → WebM 투명 배경)
        logger.info(f"[{video_id}] Step 3: 배경 제거 시작 (WebM 투명)")
        temp_dir = tempfile.gettempdir()
        cutout_path = os.path.join(temp_dir, f"{video_id}_cutout.webm")
        run_rvm_cutout_in_worker(cropped_path, cutout_path, transparent=True)
        logger.info(f"[{video_id}] Step 3: 배경 제거 완료: {cutout_path}")

        # Step 4: 영상 자르기 (WebM 유지)
        logger.info(f"[{video_id}] Step 4: 영상 자르기 시작")
        idle_path, action_path = video_splitter.split_video_webm(cutout_path, video_id)
        logger.info(f"[{video_id}] Step 4: 영상 자르기 완료. Idle: {idle_path}, Action: {action_path}")

        # Step 5: GCP 업로드
        logger.info(f"[{video_id}] Step 5: GCP 업로드 시작")
        idle_gcp_path = gcp_storage.upload_video(idle_path, video_id, "idle.webm")
        action_gcp_path = gcp_storage.upload_video(action_path, video_id, "action.webm")
        logger.info(f"[{video_id}] Step 5: GCP 업로드 완료")
        logger.info(f"[{video_id}] idlePath: {idle_gcp_path}")
        logger.info(f"[{video_id}] actionPath: {action_gcp_path}")

        # Step 6: Spring 완료 콜백
        logger.info(f"[{video_id}] Step 6: Spring 완료 콜백 호출")
        await spring_callback.send_complete_callback(video_id, idle_gcp_path, action_gcp_path)
        logger.info(f"[{video_id}] 전체 파이프라인 성공적으로 완료.")

    except Exception as e:
        # 실패 시 Spring에 FAILED 콜백
        error_message = f"[{video_id}] 파이프라인 실패: {type(e).__name__} - {e}"
        logger.error(error_message, exc_info=True)
        await spring_callback.send_fail_callback(video_id, str(e))

    finally:
        # 임시 파일 정리
        logger.info(f"[{video_id}] 임시 파일 정리 시작")
        cleaned_files = []
        for path in [raw_video_path, cropped_path, cutout_path, idle_path, action_path]:
            if path and os.path.exists(path):
                try:
                    os.remove(path)
                    cleaned_files.append(path)
                except OSError as e:
                    logger.error(f"[{video_id}] 임시 파일 삭제 실패 {path}: {e}")
        if cleaned_files:
            logger.info(f"[{video_id}] 다음 임시 파일 정리 완료: {', '.join(cleaned_files)}")


@router.get("/ai/api-keys/status")
async def get_api_key_status():
    """
    API 키 상태를 확인하는 엔드포인트.
    - 전체 키 개수
    - 사용 가능한 키 개수
    - Cooldown 중인 키 목록 (마스킹됨)
    """
    try:
        manager = get_manager()
        return manager.get_status()
    except RuntimeError as e:
        return {"error": str(e)}
