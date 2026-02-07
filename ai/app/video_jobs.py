import asyncio
import logging
import sys
from redis import Redis

from app.video_pipeline import process_video
from app.rq_config import get_redis_connection

logger = logging.getLogger(__name__)

# ==========================================
# [STARTUP CHECK] 워커 시작 시 Redis 연결 확인
# ==========================================
print("\n" + "⚙️" * 30)
print("🔍 [RQ WORKER] Redis 연결 상태 확인 중...")
try:
    conn = get_redis_connection()
    if conn.ping():
        print("✅ [RQ WORKER] Redis 연결 성공! 작업을 기다립니다...")
    else:
        print("⚠️ [RQ WORKER] Redis 응답이 없습니다. 설정을 확인하세요.")
except Exception as e:
    print(f"❌ [RQ WORKER] Redis 접속 실패: {e}")
    print("시스템을 종료하거나 설정을 다시 확인해야 합니다.")
print("⚙️" * 30 + "\n", flush=True)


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
    print("\n" + "🚀" * 20)
    print(f"📡 [JOB RECEIVED] 새로운 영상 생성 요청!")
    print(f"🔹 ID    : {video_id}")
    print(f"🔹 Prompt: {prompt}")
    print("🚀" * 20 + "\n", flush=True)

    logger.info(f"[{video_id}] RQ job started")
    
    try:
        _run_async(
            process_video(
                video_id=video_id,
                prompt=prompt,
                image_url=image_url,
                raise_retryable_errors=True,
            )
        )
        
        print(f"✔️ [COMPLETED] 작업 완료 (ID: {video_id})", flush=True)
        logger.info(f"[{video_id}] RQ job finished")

    except Exception as e:
        print(f"💥 [ERROR] 작업 처리 중 오류: {str(e)}", flush=True)
        logger.error(f"[{video_id}] RQ job failed: {e}", exc_info=True)
        raise e