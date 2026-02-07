import os
import logging
from typing import Optional

from redis import Redis
from rq import Queue
from rq import Retry

logger = logging.getLogger(__name__)

_redis_conn: Optional[Redis] = None
_queue: Optional[Queue] = None


def is_rq_enabled() -> bool:
    return os.getenv("RQ_ENABLED", "false").strip().lower() in {"1", "true", "yes", "on"}


def get_job_timeout_seconds() -> int:
    raw = os.getenv("RQ_JOB_TIMEOUT_SECONDS", "3600").strip()
    try:
        value = int(raw)
    except ValueError:
        logger.warning(f"Invalid RQ_JOB_TIMEOUT_SECONDS={raw!r}, using default=3600")
        return 3600
    return max(60, value)


def get_retry() -> Retry | None:
    raw_max = os.getenv("RQ_RETRY_MAX", "3").strip()
    try:
        max_retry = int(raw_max)
    except ValueError:
        logger.warning(f"Invalid RQ_RETRY_MAX={raw_max!r}, using default=3")
        max_retry = 3

    if max_retry <= 0:
        return None

    raw_intervals = os.getenv("RQ_RETRY_INTERVALS_SECONDS", "60,300,600").strip()
    intervals: list[int] = []
    for part in raw_intervals.split(","):
        part = part.strip()
        if not part:
            continue
        try:
            intervals.append(int(part))
        except ValueError:
            logger.warning(
                f"Invalid retry interval {part!r} in RQ_RETRY_INTERVALS_SECONDS={raw_intervals!r}"
            )
    if not intervals:
        intervals = [60, 300, 600]

    return Retry(max=max_retry, interval=intervals)


def get_redis_connection() -> Redis:
    global _redis_conn
    if _redis_conn is not None:
        return _redis_conn

    redis_url = os.getenv("REDIS_URL")
    if redis_url:
        _redis_conn = Redis.from_url(redis_url)
        return _redis_conn

    host = os.getenv("REDIS_HOST", "localhost")
    port = int(os.getenv("REDIS_PORT", "6379"))
    db = int(os.getenv("REDIS_DB", "0"))
    password = os.getenv("REDIS_PASSWORD")

    _redis_conn = Redis(host=host, port=port, db=db, password=password)
    return _redis_conn


def get_queue() -> Queue:
    global _queue
    if _queue is not None:
        return _queue

    is_async_mode = is_rq_enabled()
    print(f"RQ Config: is_async={is_async_mode}")

    queue_name = os.getenv("RQ_QUEUE_NAME", "video_generation")
    _queue = Queue(name=queue_name, is_async=is_async_mode, connection=get_redis_connection())
    return _queue
