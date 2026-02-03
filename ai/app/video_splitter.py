import subprocess
import os
import tempfile
import logging

logger = logging.getLogger(__name__)

# 최종 출력 스펙 (3:4)
TARGET_WIDTH = 720
TARGET_HEIGHT = 960
TARGET_FPS = 30
FFMPEG_PRESET = "fast"
FFMPEG_CRF = "28"


def crop_video(input_path: str, video_id: str) -> str:
    """
    9:16로 생성된 영상을 3:4(720x960)로 중앙 크롭한다.

    Args:
        input_path: 원본 영상 로컬 경로
        video_id: 영상 ID (임시 파일명에 사용)

    Returns:
        크롭된 영상의 로컬 파일 경로

    Raises:
        subprocess.CalledProcessError: ffmpeg 실행 실패 시
    """
    temp_dir = tempfile.gettempdir()
    output_path = os.path.join(temp_dir, f"{video_id}_cropped.mp4")

    # 9:16 → 3:4 중앙 크롭 후 720x960으로 스케일
    vf = (
        "crop=iw:ih*3/4:0:(ih-ih*3/4)/2,"
        f"scale={TARGET_WIDTH}:{TARGET_HEIGHT},setsar=1,fps={TARGET_FPS}"
    )

    logger.info(f"[{video_id}] Cropping video to 3:4 (720x960)")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", input_path,
        "-vf", vf,
        "-c:v", "libx264",
        "-preset", FFMPEG_PRESET,
        "-crf", FFMPEG_CRF,
        output_path
    ], check=True, capture_output=True)

    logger.info(f"[{video_id}] Crop complete: {output_path}")
    return output_path


def split_video(input_path: str, video_id: str) -> tuple[str, str]:
    """
    영상을 1~4초, 4~8초로 자른다.

    Args:
        input_path: 원본 영상 로컬 경로
        video_id: 영상 ID (임시 파일명에 사용)

    Returns:
        (idle_path, action_path) — 잘린 영상의 로컬 파일 경로 튜플

    Raises:
        subprocess.CalledProcessError: ffmpeg 실행 실패 시
    """
    temp_dir = tempfile.gettempdir()

    idle_path = os.path.join(temp_dir, f"{video_id}_idle.mp4")
    action_path = os.path.join(temp_dir, f"{video_id}_action.mp4")

    # 1~4초 (idle) - 재인코딩
    logger.info(f"[{video_id}] Splitting idle segment (1-4s)")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", input_path,
        "-ss", "1",
        "-t", "3",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "128k",
        idle_path
    ], check=True, capture_output=True)

    # 4~8초 (action) - 재인코딩
    logger.info(f"[{video_id}] Splitting action segment (4-8s)")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", input_path,
        "-ss", "4",
        "-t", "4",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "128k",
        action_path
    ], check=True, capture_output=True)

    logger.info(f"[{video_id}] Split complete: {idle_path}, {action_path}")
    return idle_path, action_path


def split_video_webm(input_path: str, video_id: str) -> tuple[str, str]:
    """
    WebM 영상을 2~4초, 4~8초로 자른다 (알파 채널 유지).

    Args:
        input_path: 원본 WebM 영상 로컬 경로
        video_id: 영상 ID (임시 파일명에 사용)

    Returns:
        (idle_path, action_path) — 잘린 영상의 로컬 파일 경로 튜플

    Raises:
        subprocess.CalledProcessError: ffmpeg 실행 실패 시
    """
    temp_dir = tempfile.gettempdir()

    idle_path = os.path.join(temp_dir, f"{video_id}_idle.webm")
    action_path = os.path.join(temp_dir, f"{video_id}_action.webm")

    # 2~4초 (idle) - WebM VP9 알파 유지
    logger.info(f"[{video_id}] Splitting idle segment (2-4s) [WebM]")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", input_path,
        "-ss", "2",
        "-t", "2",
        "-c:v", "libvpx-vp9",
        "-pix_fmt", "yuva420p",
        "-b:v", "2M",
        "-auto-alt-ref", "0",
        "-an",
        idle_path
    ], check=True, capture_output=True)

    # 4~8초 (action) - WebM VP9 알파 유지
    logger.info(f"[{video_id}] Splitting action segment (4-8s) [WebM]")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", input_path,
        "-ss", "4",
        "-t", "4",
        "-c:v", "libvpx-vp9",
        "-pix_fmt", "yuva420p",
        "-b:v", "2M",
        "-auto-alt-ref", "0",
        "-an",
        action_path
    ], check=True, capture_output=True)

    logger.info(f"[{video_id}] Split complete (WebM): {idle_path}, {action_path}")
    return idle_path, action_path
