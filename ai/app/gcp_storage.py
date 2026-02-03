import os
import sys
import logging
from google.cloud import storage

# 상위 디렉토리의 config 임포트
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import settings

logger = logging.getLogger(__name__)


def upload_video(file_path: str, video_id: str, file_name: str) -> str:
    """
    파일을 GCP Cloud Storage에 업로드한다.

    Args:
        file_path: 로컬 파일 경로
        video_id: 영상 ID
        file_name: 저장할 파일명 (예: "idle.mp4", "action.mp4")

    Returns:
        GCP path (예: "videos/550e8400-.../idle.mp4")
        전체 URL은 반환하지 않는다.

    Raises:
        google.cloud.exceptions.GoogleCloudError: 업로드 실패 시
    """
    client = storage.Client()
    bucket = client.bucket(settings.GCP_BUCKET_NAME)

    # 저장 경로: videos/{videoId}/{fileName}
    gcp_path = f"videos/{video_id}/{file_name}"
    blob = bucket.blob(gcp_path)
    blob.upload_from_filename(file_path)

    logger.info(f"[{video_id}] Uploaded {file_name} to gs://{settings.GCP_BUCKET_NAME}/{gcp_path}")
    return gcp_path  # path만 반환
