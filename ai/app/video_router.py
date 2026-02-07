import logging
from fastapi import APIRouter, BackgroundTasks
from fastapi import HTTPException

from app.schemas import VideoGenerateRequest
from app.api_key_manager import get_manager
from app.rq_config import (
    get_queue,
    get_redis_connection,
    get_job_timeout_seconds,
    get_retry,
    is_rq_enabled,
)
from app.video_jobs import process_video_job
from app.video_pipeline import process_video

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

    - 기본 동작: FastAPI BackgroundTasks로 처리 후 즉시 200 반환
    - RQ 활성화 시: Redis 큐에 enqueue 후 즉시 200 반환 (권장)
    """
    logger.info(f"[{request.video_id}] 영상 생성 요청 수신.")

    if is_rq_enabled():
        try:
            from rq.exceptions import JobAlreadyExistsError
            from rq.job import Job

            queue = get_queue()
            job_id = f"video:{request.video_id}"
            try:
                retry = get_retry()
                job = queue.enqueue(
                    process_video_job,
                    request.video_id,
                    request.prompt,
                    request.image_url,
                    job_id=job_id,
                    job_timeout=get_job_timeout_seconds(),
                    result_ttl=3600,
                    failure_ttl=86400,
                    retry=retry,
                )
                logger.info(f"[{request.video_id}] RQ enqueue 완료: jobId={job.id}")
                return {"status": "accepted", "videoId": request.video_id, "jobId": job.id}
            except JobAlreadyExistsError:
                existing = Job.fetch(job_id, connection=get_redis_connection())
                logger.info(f"[{request.video_id}] RQ job already exists: jobId={existing.id}")
                return {"status": "accepted", "videoId": request.video_id, "jobId": existing.id}
        except Exception as e:
            logger.error(
                f"[{request.video_id}] RQ enqueue 실패. BackgroundTasks로 fallback: {e}",
                exc_info=True,
            )

    logger.info(f"[{request.video_id}] 백그라운드 처리 시작 (BackgroundTasks)")
    background_tasks.add_task(
        process_video,
        video_id=request.video_id,
        prompt=request.prompt,
        image_url=request.image_url,
    )
    return {"status": "accepted", "videoId": request.video_id}


@router.get("/ai/videos/{video_id}/job-status")
async def get_job_status(video_id: str):
    """RQ 활성화 시, video_id 기반 job 상태를 조회한다."""
    if not is_rq_enabled():
        raise HTTPException(status_code=400, detail="RQ is disabled (RQ_ENABLED=false)")

    from rq.job import Job
    from rq.exceptions import NoSuchJobError

    job_id = f"video:{video_id}"
    try:
        job = Job.fetch(job_id, connection=get_redis_connection())
    except NoSuchJobError:
        raise HTTPException(status_code=404, detail="Job not found")

    return {
        "job_id": job.id,
        "status": job.get_status(),
        "created_at": job.created_at,
        "started_at": job.started_at,
        "ended_at": job.ended_at,
        "exc_info": job.exc_info[-2000:] if job.exc_info else None,
    }


@router.get("/ai/queue/stats")
async def get_queue_stats():
    """RQ 큐 상태를 조회한다(운영/디버깅용)."""
    if not is_rq_enabled():
        raise HTTPException(status_code=400, detail="RQ is disabled (RQ_ENABLED=false)")

    from rq.registry import StartedJobRegistry, FinishedJobRegistry, FailedJobRegistry, DeferredJobRegistry

    queue = get_queue()
    started = StartedJobRegistry(queue=queue)
    finished = FinishedJobRegistry(queue=queue)
    failed = FailedJobRegistry(queue=queue)
    deferred = DeferredJobRegistry(queue=queue)

    workers = queue.workers

    return {
        "queue": queue.name,
        "queued": len(queue),
        "started": len(started),
        "finished": len(finished),
        "failed": len(failed),
        "deferred": len(deferred),
        "workers": len(workers),
        "worker_names": [w.name for w in workers],
    }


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
