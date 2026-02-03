import base64
import os
import tempfile
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Gemini/Veo API 설정
    GEMINI_API_KEY: str

    # Veo 모델명
    VEO_MODEL_NAME: str = "veo-3.1-fast-generate-preview"

    # GCP Cloud Storage 설정
    GCP_BUCKET_NAME: str = ""
    GCP_CREDENTIALS: str = ""  # Base64로 인코딩된 서비스 계정 키

    # Spring Boot 서버 URL (콜백용)
    SPRING_BASE_URL: str = "http://localhost:8080"

    # Pydantic v2 settings configuration
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def setup_gcp_credentials(self):
        """GCP 인증 설정 - Base64 디코딩 후 임시 파일로 저장"""
        if self.GCP_CREDENTIALS:
            # Base64 디코딩
            decoded = base64.b64decode(self.GCP_CREDENTIALS).decode("utf-8")
            # 임시 파일로 저장
            fd, path = tempfile.mkstemp(suffix=".json")
            with os.fdopen(fd, "w") as f:
                f.write(decoded)
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = path


# 싱글톤처럼 사용될 설정 인스턴스
settings = Settings()
settings.setup_gcp_credentials()
