export const SEGMENTATION_CONFIG = {
    // 입력 해상도 (MediaPipe 처리용)
    // 최대 품질: 1280x720 (다운스케일 없음)
    INPUT_WIDTH: 1280, 
    INPUT_HEIGHT: 720,
    
    // 출력 해상도 (최종 렌더링)
    OUTPUT_WIDTH: 1280,
    OUTPUT_HEIGHT: 720,
    
    // Temporal Smoothing
    SMOOTHING_ALPHA: 0.7, 
    
    // 마스크 후처리
    BLUR_RADIUS: 2.5, // px
    BRIGHTNESS: 200,
    CONTRAST: 200, 
    THRESHOLD: 128, // 0-255
    
    // Edge Blending (경계선 부드럽게)
    ENABLE_EDGE_BLENDING: true,
    EDGE_SAMPLE_RADIUS: 5, // 주변 배경색 샘플링 반경
    EDGE_BLEND_DEPTH: 2, // 경계 안쪽으로 블렌딩할 레이어 수 (1-3)
    
    // MediaPipe 옵션
    MODEL_SELECTION: 1,// 0 = 근거리, 1 = 전신
    SELFIE_MODE: false,
    
    // 성능
    TARGET_FPS: 30,
} as const;

export const MEDIAPIPE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation';