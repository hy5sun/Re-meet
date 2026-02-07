import os
import sys
import logging
import httpx

# 상위 디렉토리의 config 임포트
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import settings

from app.schemas import VideoCompleteCallback, VideoFailCallback

logger = logging.getLogger(__name__)


async def send_complete_callback(video_id: str, idle_path: str, action_path: str):
    """영상 생성 완료 시 Spring에 콜백한다."""
    url = f"{settings.SPRING_BASE_URL}/api/v1/videos/{video_id}/complete"
    payload = VideoCompleteCallback(
        idlePosePath=idle_path,
        actionPosePath=action_path
    )
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, json=payload.model_dump())
            response.raise_for_status()
            logger.info(f"[{video_id}] Spring 완료 콜백 성공: {url}")
    except httpx.HTTPError as e:
        details = repr(e)
        if isinstance(e, httpx.HTTPStatusError):
            details = (
                f"{details} "
                f"status={e.response.status_code} "
                f"body={e.response.text[:500]}"
            )
        logger.error(f"[{video_id}] Spring 완료 콜백 실패: {details}", exc_info=True)
        # 콜백 실패는 로깅만 하고 에러를 다시 발생시키지는 않음


async def send_fail_callback(video_id: str, error: str):
    """영상 생성 실패 시 Spring에 콜백한다."""
    url = f"{settings.SPRING_BASE_URL}/api/v1/videos/{video_id}/fail"
    payload = VideoFailCallback(error=error)
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, json=payload.model_dump())
            response.raise_for_status()
            logger.info(f"[{video_id}] Spring 실패 콜백 성공: {url}")
    except httpx.HTTPError as e:
        details = repr(e)
        if isinstance(e, httpx.HTTPStatusError):
            details = (
                f"{details} "
                f"status={e.response.status_code} "
                f"body={e.response.text[:500]}"
            )
        logger.error(f"[{video_id}] Spring 실패 콜백 자체도 실패: {details}", exc_info=True)
        # 콜백 자체가 실패해도 무시 (로그만 남김)
