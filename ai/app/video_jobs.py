import asyncio
import logging

from app.video_pipeline import process_video

logger = logging.getLogger(__name__)


def _run_async(coro):
    try:
        running_loop = asyncio.get_running_loop()
    except RuntimeError:
        running_loop = None

    if running_loop and running_loop.is_running():
        loop = asyncio.new_event_loop()
        try:
            return loop.run_until_complete(coro)
        finally:
            loop.close()

    return asyncio.run(coro)


def process_video_job(video_id: str, prompt: str, image_url: str) -> None:
    """
    RQ Worker에서 실행되는 작업 함수(동기).
    내부적으로 async 파이프라인을 실행한다.
    """
    logger.info(f"[{video_id}] RQ job started")
    _run_async(
        process_video(
            video_id=video_id,
            prompt=prompt,
            image_url=image_url,
            raise_retryable_errors=True,
        )
    )
    logger.info(f"[{video_id}] RQ job finished")
