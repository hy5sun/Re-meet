import os
import tempfile
import logging

from app import veo3_client, video_splitter, gcp_storage, spring_callback
from app.veo3_client import VeoQuotaExceededError
from remove_bg import run_rvm_cutout_in_worker

logger = logging.getLogger(__name__)


def _is_retryable_error(error: Exception) -> bool:
    return isinstance(error, VeoQuotaExceededError)


async def process_video(
    video_id: str,
    prompt: str,
    image_url: str,
    *,
    raise_retryable_errors: bool = False,
) -> None:
    """
    전체 영상 생성 파이프라인 실행.

    순서:
    1. Veo 영상 생성 (동기 호출)
    2. 3:4 크롭 (9:16 → 720x960)
    3. 배경 제거 (RVM cutout → WebM 투명)
    4. ffmpeg로 영상 자르기 (idle/action)
    5. GCP Cloud Storage 업로드
    6. Spring 완료 콜백
    """

    raw_video_path = None
    cropped_path = None
    cutout_path = None
    idle_path = None
    action_path = None

    try:
        logger.info(f"[{video_id}] Step 1: Veo3 영상 생성 시작")
        raw_video_path = veo3_client.generate_video(prompt, image_url, video_id)
        logger.info(f"[{video_id}] Step 1: Veo3 영상 생성 완료: {raw_video_path}")

        logger.info(f"[{video_id}] Step 2: 3:4 크롭 시작")
        cropped_path = video_splitter.crop_video(raw_video_path, video_id)
        logger.info(f"[{video_id}] Step 2: 3:4 크롭 완료: {cropped_path}")

        logger.info(f"[{video_id}] Step 3: 배경 제거 시작 (WebM 투명)")
        temp_dir = tempfile.gettempdir()
        cutout_path = os.path.join(temp_dir, f"{video_id}_cutout.webm")
        run_rvm_cutout_in_worker(cropped_path, cutout_path, transparent=True)
        logger.info(f"[{video_id}] Step 3: 배경 제거 완료: {cutout_path}")

        logger.info(f"[{video_id}] Step 4: 영상 자르기 시작")
        idle_path, action_path = video_splitter.split_video_webm(cutout_path, video_id)
        logger.info(f"[{video_id}] Step 4: 영상 자르기 완료. Idle: {idle_path}, Action: {action_path}")

        logger.info(f"[{video_id}] Step 5: GCP 업로드 시작")
        idle_gcp_path = gcp_storage.upload_video(idle_path, video_id, "idle.webm")
        action_gcp_path = gcp_storage.upload_video(action_path, video_id, "action.webm")
        logger.info(f"[{video_id}] Step 5: GCP 업로드 완료")
        logger.info(f"[{video_id}] idlePath: {idle_gcp_path}")
        logger.info(f"[{video_id}] actionPath: {action_gcp_path}")

        logger.info(f"[{video_id}] Step 6: Spring 완료 콜백 호출")
        await spring_callback.send_complete_callback(video_id, idle_gcp_path, action_gcp_path)
        logger.info(f"[{video_id}] 전체 파이프라인 성공적으로 완료.")

    except Exception as e:
        if raise_retryable_errors and _is_retryable_error(e):
            logger.warning(
                f"[{video_id}] 파이프라인 실패(재시도 예정): {type(e).__name__} - {e}",
                exc_info=True,
            )
            raise

        logger.error(
            f"[{video_id}] 파이프라인 실패: {type(e).__name__} - {e}",
            exc_info=True,
        )
        await spring_callback.send_fail_callback(video_id, str(e))

    finally:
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
