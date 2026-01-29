import io
import os
import re
import shutil
import subprocess
import tempfile
import time
import urllib.request
from datetime import datetime
from pathlib import Path
from PIL import Image
from google import genai
from google.genai import types

from config import settings
from remove_bg import run_rvm_cutout_in_worker


class VeoGenerationError(Exception):
    """영상 생성 중 일반적인 오류 발생"""
    pass


class VeoQuotaExceededError(VeoGenerationError):
    """API 사용 한도 초과"""
    pass


class VeoContentFilterError(VeoGenerationError):
    """콘텐츠 필터링에 걸림"""
    pass


# 최종 출력 스펙 (3:4)
TARGET_WIDTH = 720
TARGET_HEIGHT = 960
TARGET_FPS = 30

FFMPEG_PRESET = "fast"
FFMPEG_CRF = "28"

# 저장 경로
VIDEO_DIR = Path(__file__).resolve().parent / "video"


def _process_image(image_bytes: bytes) -> bytes:
    """이미지 리사이즈 및 JPEG 변환"""
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            if img.mode != "RGB":
                img = img.convert("RGB")
            img.thumbnail((1024, 1024))

            img_byte_arr = io.BytesIO()
            img.save(img_byte_arr, format="JPEG", quality=85)
            return img_byte_arr.getvalue()
    except Exception as e:
        raise ValueError(f"이미지 처리 실패: {e}")


def _extract_download_uri(video_obj) -> str:
    """비디오 다운로드 URI 추출"""
    if hasattr(video_obj, "uri") and video_obj.uri:
        return video_obj.uri

    match = re.search(r"uri=['\"]?(https://[^,\s'\">]+)", str(video_obj))
    if match:
        return match.group(1)

    raise VeoGenerationError("결과에서 비디오 다운로드 URI를 찾을 수 없습니다.")


def _optimize_video_with_ffmpeg(input_path: str) -> str:
    """9:16로 생성된 영상을 3:4(720x960)로 중앙 크롭"""
    with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as tmp_out:
        output_path = tmp_out.name

    vf = (
        "crop=iw:ih*3/4:0:(ih-ih*3/4)/2,"
        f"scale={TARGET_WIDTH}:{TARGET_HEIGHT},setsar=1,fps={TARGET_FPS}"
    )

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_path,
        "-vf",
        vf,
        "-c:v",
        "libx264",
        "-preset",
        FFMPEG_PRESET,
        "-crf",
        FFMPEG_CRF,
        output_path,
    ]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, check=False)
    except FileNotFoundError:
        if os.path.exists(output_path):
            os.remove(output_path)
        raise VeoGenerationError("FFmpeg가 설치되어 있지 않거나 PATH에 없습니다.")

    if result.returncode != 0:
        if os.path.exists(output_path):
            os.remove(output_path)
        stderr_tail = (result.stderr or "").strip().splitlines()[-5:]
        stderr_msg = "\n".join(stderr_tail) if stderr_tail else "알 수 없는 FFmpeg 오류"
        raise VeoGenerationError(f"FFmpeg 최적화 실패: {stderr_msg}")

    try:
        if os.path.exists(input_path):
            os.remove(input_path)
    except Exception as e:
        print(f"Warning: failed to remove original video {input_path}: {e}")

    return output_path


def _apply_matte_with_ffmpeg(input_path: str, matte_path: str) -> str:
    """알파 매트를 적용해 배경 제거 효과를 낸다."""
    with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as tmp_out:
        output_path = tmp_out.name

    # MP4는 알파를 유지하지 못하므로, 흰 배경에 합성해서 결과를 눈에 보이게 만든다.
    # RVM의 pha는 전경(alpha=1)에 흰색이므로 반전하지 않는다.
    filter_complex = (
        f"[0:v]scale={TARGET_WIDTH}:{TARGET_HEIGHT},format=rgba[fg];"
        f"[1:v]scale={TARGET_WIDTH}:{TARGET_HEIGHT},format=gray[matte];"
        f"color=c=white:s={TARGET_WIDTH}x{TARGET_HEIGHT}[bg];"
        "[fg][matte]alphamerge[cut];"
        "[bg][cut]overlay=format=auto,format=yuv420p"
    )

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_path,
        "-i",
        matte_path,
        "-filter_complex",
        filter_complex,
        "-c:v",
        "libx264",
        "-preset",
        FFMPEG_PRESET,
        "-crf",
        FFMPEG_CRF,
        output_path,
    ]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, check=False)
    except FileNotFoundError:
        if os.path.exists(output_path):
            os.remove(output_path)
        raise VeoGenerationError("FFmpeg가 설치되어 있지 않거나 PATH에 없습니다.")

    if result.returncode != 0:
        if os.path.exists(output_path):
            os.remove(output_path)
        stderr_tail = (result.stderr or "").strip().splitlines()[-5:]
        stderr_msg = "\n".join(stderr_tail) if stderr_tail else "알 수 없는 FFmpeg 오류"
        raise VeoGenerationError(f"FFmpeg 알파 합성 실패: {stderr_msg}")

    return output_path

def _persist_video(final_path: str) -> str:
    """최종 영상을 workspace/video 폴더에 저장하고 경로를 반환"""
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"veo_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4"
    saved_path = VIDEO_DIR / filename
    shutil.move(final_path, saved_path)
    return str(saved_path)


def _safe_remove(path: str):
    try:
        if path and os.path.exists(path):
            os.remove(path)
    except Exception as e:
        print(f"Warning: failed to remove {path}: {e}")


def generate_and_download_video(raw_image_bytes: bytes, prompt_text: str) -> str:
    """Veo 생성 → 다운로드 → 3:4 변환 → 누끼 → FFmpeg 합성 → 저장"""
    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    processed_image = _process_image(raw_image_bytes)

    prompt_to_use = prompt_text.strip()
    if not prompt_to_use:
        raise ValueError("prompt는 필수이며 공백일 수 없습니다.")

    optimized_path = ""
    cutout_path = ""

    try:
        config = types.GenerateVideosConfig(
            aspect_ratio="9:16",
            resolution="720p",
            duration_seconds=8,
            person_generation="allow_adult",
        )
        image_input = types.Image(
            image_bytes=processed_image,
            mime_type="image/jpeg",
        )

        operation = client.models.generate_videos(
            model=settings.VEO_MODEL_NAME,
            prompt=prompt_to_use,
            image=image_input,
            config=config,
        )

        while not operation.done:
            time.sleep(3)
            operation = client.operations.get(operation)

        final_response = getattr(operation, "result", None) or getattr(operation, "response", None)

        if not final_response or not final_response.generated_videos:
            reason = "알 수 없는 이유"
            if hasattr(final_response, "rai_media_filtered_reasons") and final_response.rai_media_filtered_reasons:
                reason = f"콘텐츠 필터링됨: {final_response.rai_media_filtered_reasons}"
                raise VeoContentFilterError(reason)
            raise VeoGenerationError(f"영상 생성 실패. {reason}")

        video_uri = _extract_download_uri(final_response.generated_videos[0])

        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as tmp_file:
            req = urllib.request.Request(
                video_uri,
                headers={"x-goog-api-key": settings.GEMINI_API_KEY},
            )
            with urllib.request.urlopen(req) as response:
                tmp_file.write(response.read())
            original_path = tmp_file.name

        # 1) 3:4 변환
        print("[DEBUG] 1) Starting FFmpeg crop...")
        optimized_path = _optimize_video_with_ffmpeg(original_path)
        print("[DEBUG] 1) FFmpeg crop done!")

        # 2) 누끼 + 배경 합성 (영구 워커 프로세스에서 실행 - 모델 캐싱 + 스레드 충돌 방지)
        print("[DEBUG] 2) Starting RVM cutout (worker process)...")
        with tempfile.NamedTemporaryFile(delete=False, suffix="_cutout.mp4") as tmp_cutout:
            cutout_path = tmp_cutout.name

        run_rvm_cutout_in_worker(optimized_path, cutout_path, bg_bgr=(255, 255, 255))
        print("[DEBUG] 2) RVM cutout done!")

        # 3) 저장
        print("[DEBUG] 3) Saving final video...")
        saved_path = _persist_video(cutout_path)
        print(f"[DEBUG] 3) Saved to: {saved_path}")
        return saved_path

    except Exception as e:
        error_msg = str(e)

        if "429" in error_msg or "ResourceExhausted" in error_msg:
            raise VeoQuotaExceededError("API 사용 한도를 초과했습니다.")

        if isinstance(e, VeoGenerationError):
            raise e

        raise VeoGenerationError(f"Veo 서비스 내부 오류: {e}")

    finally:
        # 저장된 최종본 외 중간 산출물 정리
        _safe_remove(optimized_path)

