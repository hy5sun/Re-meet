import time
import re
import os
import sys
import urllib.request
import io
import tempfile
from google import genai
from google.genai import types
from PIL import Image
import httpx
import logging

# 상위 디렉토리의 config 임포트
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import settings

logger = logging.getLogger(__name__)


class VeoGenerationError(Exception):
    """영상 생성 중 일반적인 오류 발생"""
    pass


class VeoQuotaExceededError(VeoGenerationError):
    """API 사용 한도 초과"""
    pass


class VeoContentFilterError(VeoGenerationError):
    """콘텐츠 필터링에 걸림"""
    pass


def _process_image(image_bytes: bytes) -> bytes:
    """이미지 리사이즈 및 JPEG 변환"""
    with Image.open(io.BytesIO(image_bytes)) as img:
        if img.mode != "RGB":
            img = img.convert("RGB")
        img.thumbnail((1024, 1024))

        img_byte_arr = io.BytesIO()
        img.save(img_byte_arr, format="JPEG", quality=85)
        return img_byte_arr.getvalue()


def _extract_download_uri(video_obj) -> str:
    """비디오 다운로드 URI 추출 (3중 안전장치)"""
    # 방법 1: 직접 uri 속성
    if hasattr(video_obj, "uri") and video_obj.uri:
        return video_obj.uri

    # 방법 2: 정규식으로 uri 추출
    match = re.search(r"uri=['\"]?(https://[^,\s'\">]+)", str(video_obj))
    if match:
        return match.group(1)

    # 방법 3: 다른 형태의 정규식
    match = re.search(r'uri: "([^"]+)"', str(video_obj))
    if match:
        return match.group(1)

    raise VeoGenerationError("결과에서 비디오 다운로드 URI를 찾을 수 없습니다.")


def download_image(image_url: str) -> bytes:
    """원본 이미지를 URL에서 다운로드하고, JPEG로 압축한 바이트를 반환한다."""
    with httpx.Client(timeout=30.0) as client:
        response = client.get(image_url)
        response.raise_for_status()
        img_bytes_raw = response.content

    return _process_image(img_bytes_raw)


def generate_video(prompt: str, image_url: str, video_id: str) -> str:
    """
    Veo3를 통해 영상을 생성한다. (동기 호출 — 백그라운드 태스크에서 실행됨)

    Args:
        prompt: Veo3 프롬프트 문자열
        image_url: Avatar 이미지 URL
        video_id: 영상 ID

    Returns:
        생성된 영상의 로컬 파일 경로

    Raises:
        VeoGenerationError: Veo3 호출 실패 시
        VeoQuotaExceededError: API 한도 초과 시
        VeoContentFilterError: 콘텐츠 필터링 시
    """
    logger.info(f"[{video_id}] Veo3 영상 생성 시작")
    logger.info(f"[{video_id}] Prompt: {prompt[:200]}...")  # 프롬프트 앞부분 로그

    # 이미지 다운로드 및 압축
    try:
        img_bytes = download_image(image_url)
    except httpx.HTTPError as e:
        raise VeoGenerationError(f"이미지 다운로드 실패: {e}")
    except Exception as e:
        raise VeoGenerationError(f"이미지 처리 실패: {e}")

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    config = types.GenerateVideosConfig(
        aspect_ratio="9:16",
        resolution="720p",
        duration_seconds=8,
        person_generation="allow_adult"
    )

    image_input = types.Image(
        image_bytes=img_bytes,
        mime_type="image/jpeg"
    )

    try:
        # Veo3 영상 생성 요청
        operation = client.models.generate_videos(
            model=settings.VEO_MODEL_NAME,
            prompt=prompt,
            image=image_input,
            config=config
        )

        # 완료될 때까지 polling
        while not operation.done:
            time.sleep(5)
            operation = client.operations.get(operation)

        # 결과 확인
        final_response = getattr(operation, "result", None) or getattr(operation, "response", None)

        if not final_response or not final_response.generated_videos:
            reason = "알 수 없는 이유"
            if hasattr(final_response, "rai_media_filtered_reasons") and final_response.rai_media_filtered_reasons:
                reason = f"콘텐츠 필터링됨: {final_response.rai_media_filtered_reasons}"
                raise VeoContentFilterError(reason)
            raise VeoGenerationError(f"영상 생성 실패. {reason}")

        video_uri = _extract_download_uri(final_response.generated_videos[0])
        logger.info(f"[{video_id}] 영상 URI 획득: {video_uri[:50]}...")

        # 영상 다운로드
        temp_dir = tempfile.gettempdir()
        output_path = os.path.join(temp_dir, f"{video_id}_raw.mp4")

        req = urllib.request.Request(
            video_uri,
            headers={"x-goog-api-key": settings.GEMINI_API_KEY}
        )
        with urllib.request.urlopen(req) as response:
            with open(output_path, "wb") as f:
                f.write(response.read())

        logger.info(f"[{video_id}] 영상 다운로드 완료: {output_path}")
        return output_path

    except VeoGenerationError:
        raise
    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg or "ResourceExhausted" in error_msg:
            raise VeoQuotaExceededError("API 사용 한도를 초과했습니다.")
        raise VeoGenerationError(f"Veo 서비스 내부 오류: {e}")
