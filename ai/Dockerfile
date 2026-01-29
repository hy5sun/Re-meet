# 1. Python 3.10 기반 이미지 사용
FROM python:3.10-slim

# 2. 시스템 패키지 설치 (FFmpeg 및 OpenCV 실행 환경 필수)
RUN apt-get update && apt-get install -y \
    ffmpeg \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 3. 의존성 파일 복사 및 설치
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. 소스 코드 전체 복사
COPY . .

# 5. 영상 저장용 폴더 생성 (veo.py에서 사용) 
RUN mkdir -p video

# 6. FastAPI 실행 (포트는 8000 사용)
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]