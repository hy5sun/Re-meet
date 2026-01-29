from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # .env 파일에서 이 이름의 변수를 찾아서 자동으로 주입합니다.
    # 타입 힌트를 통해 값이 없으면 서버 실행 시 에러를 발생시켜 안전성을 높입니다.
    GEMINI_API_KEY: str

    # 모델명 등도 여기서 관리하면 변경이 쉽습니다.
    VEO_MODEL_NAME: str = "veo-3.1-fast-generate-preview"

    # Pydantic v2 settings configuration
    # - Load from .env
    # - Ignore extra keys (e.g., env_mode) so startup doesn't fail
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

# 싱글톤처럼 사용될 설정 인스턴스
settings = Settings()
