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
from config import settings, api_key_manager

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


def _is_rate_limit_error(error: Exception) -> bool:
    """429 에러인지 확인한다."""
    error_msg = str(error)
    return "429" in error_msg or "ResourceExhausted" in error_msg


def _generate_video_with_key(
    api_key: str,
    model_name: str,
    prompt: str,
    img_bytes: bytes,
    video_id: str
) -> str:
    """특정 API 키와 모델로 영상을 생성한다. (내부 함수)"""
    client = genai.Client(api_key=api_key)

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

    # Veo3 영상 생성 요청
    operation = client.models.generate_videos(
        model=model_name,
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
        headers={"x-goog-api-key": api_key}
    )
    with urllib.request.urlopen(req) as response:
        with open(output_path, "wb") as f:
            f.write(response.read())

    logger.info(f"[{video_id}] 영상 다운로드 완료: {output_path}")
    return output_path


def _try_with_model(
    model_name: str,
    prompt: str,
    img_bytes: bytes,
    video_id: str
) -> str:
    """
    특정 모델로 모든 API 키를 시도한다. (내부 함수)

    Returns:
        성공 시 영상 파일 경로

    Raises:
        VeoQuotaExceededError: 모든 키가 429 에러일 때
        VeoContentFilterError: 콘텐츠 필터링 시
        VeoGenerationError: 기타 생성 오류 시
    """
    max_attempts = api_key_manager.key_count
    for attempt in range(max_attempts):
        try:
            api_key = api_key_manager.get_key()
            logger.info(
                f"[{video_id}] 시도 {attempt + 1}/{max_attempts}, "
                f"모델: {model_name}, API 키: ...{api_key[-8:]}"
            )

            return _generate_video_with_key(api_key, model_name, prompt, img_bytes, video_id)

        except RuntimeError as e:
            # 모든 키가 cooldown 상태 → 이 모델에서 더 이상 시도 불가
            logger.warning(f"[{video_id}] 모델 '{model_name}'의 모든 키가 cooldown 상태")
            raise VeoQuotaExceededError(str(e))

        except VeoContentFilterError:
            raise

        except VeoGenerationError:
            raise

        except Exception as e:
            if _is_rate_limit_error(e):
                logger.warning(
                    f"[{video_id}] API 키 한도 초과 (429), "
                    f"키: ...{api_key[-8:]}, 다음 키로 재시도"
                )
                api_key_manager.mark_rate_limited(api_key)
                continue
            else:
                raise VeoGenerationError(f"Veo 서비스 내부 오류: {e}")

    # 모든 재시도 실패
    raise VeoQuotaExceededError(f"모델 '{model_name}'의 모든 API 키가 한도를 초과했습니다.")


def generate_video(prompt: str, image_url: str, video_id: str) -> str:
    """
    Veo3를 통해 영상을 생성한다. (동기 호출 — 백그라운드 태스크에서 실행됨)

    로테이션 전략:
    1. 첫 번째 모델로 모든 API 키 시도
    2. 모든 키가 429 에러면 → 다음 모델로 전환
    3. 모든 모델의 모든 키가 실패하면 최종 에러

    Args:
        prompt: Veo3 프롬프트 문자열
        image_url: Avatar 이미지 URL
        video_id: 영상 ID

    Returns:
        생성된 영상의 로컬 파일 경로

    Raises:
        VeoGenerationError: Veo3 호출 실패 시
        VeoQuotaExceededError: 모든 모델의 모든 API 키가 한도 초과 시
        VeoContentFilterError: 콘텐츠 필터링 시
    """
    logger.info(f"[{video_id}] Veo3 영상 생성 시작")
    logger.info(f"[{video_id}] Prompt: {prompt[:200]}...")

    # 이미지 다운로드 및 압축 (한 번만 수행)
    try:
        img_bytes = download_image(image_url)
    except httpx.HTTPError as e:
        raise VeoGenerationError(f"이미지 다운로드 실패: {e}")
    except Exception as e:
        raise VeoGenerationError(f"이미지 처리 실패: {e}")

    # 사용할 모델 목록 가져오기
    models = settings.get_models()
    logger.info(f"[{video_id}] 사용 가능한 모델: {models}")

    last_error = None

    for model_idx, model_name in enumerate(models):
        try:
            logger.info(
                f"[{video_id}] 모델 {model_idx + 1}/{len(models)} 시도: {model_name}"
            )

            # 다음 모델 시도 전에 키 매니저의 cooldown 초기화
            if model_idx > 0:
                api_key_manager.reset_cooldowns()
                logger.info(f"[{video_id}] API 키 cooldown 초기화 (새 모델 시도)")

            return _try_with_model(model_name, prompt, img_bytes, video_id)

        except VeoQuotaExceededError as e:
            # 이 모델의 모든 키가 실패 → 다음 모델로 전환
            last_error = e
            logger.warning(
                f"[{video_id}] 모델 '{model_name}' 실패, "
                f"다음 모델로 전환 시도"
            )
            continue

        except VeoContentFilterError:
            # 콘텐츠 필터링은 모델 문제가 아니므로 바로 전파
            raise

        except VeoGenerationError:
            # 일반 생성 오류도 바로 전파
            raise

    # 모든 모델, 모든 키 실패
    raise VeoQuotaExceededError(
        f"모든 모델({len(models)}개)의 모든 API 키가 한도를 초과했습니다."
    )
