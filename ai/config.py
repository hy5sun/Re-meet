import base64
import os
import tempfile
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Gemini/Veo API 키 (쉼표로 구분하여 여러 키 등록)
    # 예: "key1,key2,key3"
    GEMINI_API_KEYS: str

    # API 키 cooldown 시간 (초) - 429 에러 후 해당 키 비활성화 시간
    API_KEY_COOLDOWN_SECONDS: int = 60

    # Veo 모델명 (쉼표로 구분하여 여러 모델 등록)
    # 모든 API 키가 실패하면 다음 모델로 전환
    # 예: "veo-3.1-fast-generate-preview,veo-3.1-generate-preview"
    VEO_MODEL_NAMES: str

    # GCP Cloud Storage 설정
    GCP_BUCKET_NAME: str
    GCP_CREDENTIALS: str  # Base64로 인코딩된 서비스 계정 키

    # Spring Boot 서버 URL (콜백용)
    SPRING_BASE_URL: str

    # Pydantic v2 settings configuration
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def get_api_keys(self) -> list[str]:
        """API 키 목록을 반환한다."""
        keys = [k.strip() for k in self.GEMINI_API_KEYS.split(",") if k.strip()]
        if not keys:
            raise ValueError("GEMINI_API_KEYS 환경 변수를 설정해주세요.")
        return keys

    def get_models(self) -> list[str]:
        """모델 목록을 반환한다."""
        models = [m.strip() for m in self.VEO_MODEL_NAMES.split(",") if m.strip()]
        if not models:
            raise ValueError("VEO_MODEL_NAMES 환경 변수를 설정해주세요.")
        return models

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

# API 키 매니저 초기화
from app.api_key_manager import init_manager
api_key_manager = init_manager(
    api_keys=settings.get_api_keys(),
    cooldown_seconds=settings.API_KEY_COOLDOWN_SECONDS
)
