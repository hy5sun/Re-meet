from pydantic import BaseModel

# Spring에서 받는 영상 생성 요청
class VideoGenerateRequest(BaseModel):
    video_id: str       # UUID string (예: "550e8400-e29b-41d4-a716-446655440000")
    prompt: str         # VideoPromptBuilder에서 생성된 Veo3 프롬프트 전체 문자열
    image_url: str      # Avatar 이미지 URL (Veo3에 input image로 전달)

# Spring에 콜백할 때 보내는 데이터
class VideoCompleteCallback(BaseModel):
    idlePosePath: str       # 예: "videos/550e8400-.../idle.mp4"
    actionPosePath: str     # 예: "videos/550e8400-.../action.mp4"

# Spring에 실패 콜백할 때 보내는 데이터
class VideoFailCallback(BaseModel):
    status: str = "FAILED"  # 상태 (기본값: FAILED)
    error: str              # 실패 사유
