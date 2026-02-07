# remove_bg.py
import os
import sys
import subprocess
import tempfile
import threading
import uuid
import cv2
import torch
import numpy as np
from tqdm import tqdm
from torchvision.transforms import functional as F
import multiprocessing as mp
import queue

# 모델을 전역으로 한 번만 로드
_model = None
_device = None

# 전용 워커 프로세스
_worker_process = None
_request_queue = None
_response_queue = None
_worker_io_lock = threading.Lock()


def _get_model():
    """모델을 싱글톤으로 로드한다."""
    global _model, _device
    if _model is None:
        _device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        print(f"[RVM] device: {_device}")
        print("[RVM] loading model via torch.hub...")
        _model = torch.hub.load("PeterL1n/RobustVideoMatting", "mobilenetv3").to(_device)
        _model.eval()
    return _model, _device


def _worker_loop(request_queue, response_queue):
    """전용 워커 프로세스 메인 루프"""
    print("[RVM Worker] Starting worker process...")
    _get_model()
    print("[RVM Worker] Model loaded, ready for jobs!")

    while True:
        try:
            job = request_queue.get()
            if job is None:  # 종료 신호
                break

            if len(job) == 3:
                job_id = None
                input_path, output_path, transparent = job
            else:
                job_id, input_path, output_path, transparent = job
            try:
                if transparent:
                    run_rvm_cutout_webm(input_path, output_path)
                else:
                    run_rvm_cutout(input_path, output_path)
                response_queue.put(("success", job_id, output_path))
            except Exception as e:
                response_queue.put(("error", job_id, str(e)))
        except Exception as e:
            response_queue.put(("error", None, str(e)))


def start_worker():
    """워커 프로세스 시작"""
    global _worker_process, _request_queue, _response_queue

    if _worker_process is not None and _worker_process.is_alive():
        return

    _request_queue = mp.Queue()
    _response_queue = mp.Queue()
    _worker_process = mp.Process(target=_worker_loop, args=(_request_queue, _response_queue))
    _worker_process.start()

    # 모델 로딩 완료 대기 (최대 60초)
    import time
    time.sleep(1)
    print("[Main] Worker process started")


def run_rvm_cutout_in_worker(input_video_path: str, output_path: str, transparent: bool = True) -> str:
    """워커 프로세스에서 RVM cutout 실행

    Args:
        input_video_path: 입력 영상 경로
        output_path: 출력 영상 경로
        transparent: True면 WebM 알파 채널 (투명 배경), False면 MP4 검정 배경
    """
    global _request_queue, _response_queue

    if _worker_process is None or not _worker_process.is_alive():
        start_worker()

    with _worker_io_lock:
        while True:
            try:
                _response_queue.get_nowait()
            except queue.Empty:
                break

        job_id = uuid.uuid4().hex
        _request_queue.put((job_id, input_video_path, output_path, transparent))
        try:
            status, response_job_id, result = _response_queue.get(timeout=600)
        except queue.Empty:
            raise RuntimeError("RVM Worker timeout (600s)")

    if response_job_id != job_id:
        raise RuntimeError(
            "RVM Worker response mismatch. "
            f"expected={job_id}, got={response_job_id}"
        )

    if status == "error":
        raise RuntimeError(f"RVM Worker Error: {result}")

    return result


def run_rvm(input_video_path: str, output_matte_path: str) -> str:
    """RobustVideoMatting으로 알파 매트 영상을 생성한다."""
    model, device = _get_model()

    cap = cv2.VideoCapture(input_video_path)
    if not cap.isOpened():
        raise RuntimeError(f"입력 영상을 열 수 없습니다: {input_video_path}")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(output_matte_path, fourcc, fps, (width, height), isColor=False)

    rec = [None] * 4
    downsample_ratio = 0.25

    print(f"[RVM] start matting: frames={total_frames}, size={width}x{height}, fps={fps}")
    with torch.no_grad():
        for _ in tqdm(range(total_frames)):
            ret, frame = cap.read()
            if not ret:
                break

            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            src = F.to_tensor(frame_rgb).unsqueeze(0).to(device)

            fgr, pha, *rec = model(src, *rec, downsample_ratio)
            mat = pha[0][0].mul(255).byte().cpu().numpy()
            out.write(mat)

    cap.release()
    out.release()

    if not os.path.exists(output_matte_path):
        raise RuntimeError(f"알파 매트 생성 실패: {output_matte_path}")

    print(f"[RVM] matte saved: {output_matte_path}")
    return output_matte_path


def run_rvm_cutout(input_video_path: str, output_path: str, bg_bgr=(0, 0, 0)) -> str:
    """알파 매트를 적용해 인물 색을 유지한 채 배경을 제거한 영상 생성 (MP4, 불투명 배경)."""
    model, device = _get_model()

    cap = cv2.VideoCapture(input_video_path)
    if not cap.isOpened():
        raise RuntimeError(f"입력 영상을 열 수 없습니다: {input_video_path}")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height), isColor=True)

    rec = [None] * 4
    downsample_ratio = 0.25

    # 배경 텐서를 미리 생성 (RGB, 0-1 범위)
    bg_rgb = (bg_bgr[2] / 255.0, bg_bgr[1] / 255.0, bg_bgr[0] / 255.0)
    bg_tensor = torch.tensor(bg_rgb, device=device, dtype=torch.float32).view(1, 3, 1, 1)

    print(f"[RVM] start cutout: frames={total_frames}, size={width}x{height}, fps={fps}")
    with torch.no_grad():
        for _ in tqdm(range(total_frames)):
            ret, frame = cap.read()
            if not ret:
                break

            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            src = F.to_tensor(frame_rgb).unsqueeze(0).to(device)

            fgr, pha, *rec = model(src, *rec, downsample_ratio)

            # torch에서 직접 합성 (numpy보다 훨씬 빠름)
            comp = fgr * pha + bg_tensor * (1 - pha)
            comp_np = comp[0].permute(1, 2, 0).mul(255).byte().cpu().numpy()
            comp_bgr = cv2.cvtColor(comp_np, cv2.COLOR_RGB2BGR)
            out.write(comp_bgr)

    cap.release()
    out.release()

    if not os.path.exists(output_path):
        raise RuntimeError(f"cutout 생성 실패: {output_path}")

    print(f"[RVM] cutout saved: {output_path}")
    return output_path


def run_rvm_cutout_webm(input_video_path: str, output_path: str) -> str:
    """알파 채널이 포함된 WebM 영상 생성 (투명 배경) - 2단계 방식."""

    # Step 1: Alpha matte 영상 생성
    temp_dir = tempfile.gettempdir()
    matte_path = os.path.join(temp_dir, f"matte_{os.path.basename(input_video_path)}")

    model, device = _get_model()

    cap = cv2.VideoCapture(input_video_path)
    if not cap.isOpened():
        raise RuntimeError(f"입력 영상을 열 수 없습니다: {input_video_path}")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    # Alpha matte 영상 저장 (흑백)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(matte_path, fourcc, fps, (width, height), isColor=False)

    rec = [None] * 4
    downsample_ratio = 0.25

    print(
        f"[RVM][{os.path.basename(output_path)}] Step 1: Alpha matte 생성 중... "
        f"frames={total_frames}, size={width}x{height}, fps={fps}"
    )
    with torch.no_grad():
        for _ in tqdm(range(total_frames)):
            ret, frame = cap.read()
            if not ret:
                break

            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            src = F.to_tensor(frame_rgb).unsqueeze(0).to(device)

            fgr, pha, *rec = model(src, *rec, downsample_ratio)
            mat = pha[0][0].mul(255).byte().cpu().numpy()
            out.write(mat)

    cap.release()
    out.release()

    if not os.path.exists(matte_path):
        raise RuntimeError(f"Alpha matte 생성 실패: {matte_path}")

    print(f"[RVM][{os.path.basename(output_path)}] Step 1 완료: {matte_path}")

    # Step 2: ffmpeg로 원본 + matte 합성해서 투명 WebM 생성
    print(f"[RVM][{os.path.basename(output_path)}] Step 2: 투명 WebM 합성 중...")
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel", "error",
        "-i", input_video_path,
        "-i", matte_path,
        "-filter_complex", "[0:v][1:v]alphamerge",
        "-c:v", "libvpx-vp9",
        "-pix_fmt", "yuva420p",
        "-b:v", "2M",
        "-auto-alt-ref", "0",
        output_path
    ]

    try:
        result = subprocess.run(cmd, capture_output=True, timeout=300)
        if result.returncode != 0:
            err = result.stderr.decode(errors="replace").strip()
            raise RuntimeError(f"ffmpeg 합성 실패 (code={result.returncode}): {err[:2000]}")
    except subprocess.TimeoutExpired:
        raise RuntimeError("ffmpeg 합성 timeout (300s)")
    finally:
        # 임시 matte 파일 삭제
        if os.path.exists(matte_path):
            os.remove(matte_path)

    if not os.path.exists(output_path):
        raise RuntimeError(f"WebM cutout 생성 실패: {output_path}")

    print(f"[RVM][{os.path.basename(output_path)}] Step 2 완료: {output_path}")
    return output_path


if __name__ == "__main__":
    # CLI 모드: python remove_bg.py cutout <input> <output> [bg_r] [bg_g] [bg_b]
    if len(sys.argv) >= 4 and sys.argv[1] == "cutout":
        input_path = sys.argv[2]
        output_path = sys.argv[3]
        bg_b = int(sys.argv[4]) if len(sys.argv) > 4 else 255
        bg_g = int(sys.argv[5]) if len(sys.argv) > 5 else 255
        bg_r = int(sys.argv[6]) if len(sys.argv) > 6 else 255
        run_rvm_cutout(input_path, output_path, bg_bgr=(bg_b, bg_g, bg_r))
    elif len(sys.argv) >= 4 and sys.argv[1] == "matte":
        input_path = sys.argv[2]
        output_path = sys.argv[3]
        run_rvm(input_path, output_path)
    else:
        # 간단 로컬 테스트용 기본값
        default_in = "generated_video1.mp4"
        default_out = "alpha_matte.mp4"

        if not os.path.exists(default_in):
            print(f"입력 영상이 없습니다: {default_in}")
        else:
            run_rvm(default_in, default_out)
