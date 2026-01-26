export const SEGMENTATION_CONFIG = {
    // 입력 해상도 (MediaPipe 처리용)
    // 입력 해상도 증가 (640x360 → 960x540)
    INPUT_WIDTH: 960, 
    INPUT_HEIGHT: 540,
    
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
    
    // MediaPipe 옵션
    MODEL_SELECTION: 1,// 0 = 근거리, 1 = 전신
    SELFIE_MODE: false,
    
    // 성능
    TARGET_FPS: 30,
} as const;

export const MEDIAPIPE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation';