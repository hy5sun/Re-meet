/**
 * 시그널링 서비스 팩토리
 * - 환경변수에 따라 Mock/Real 시그널링 서비스 생성
 * - 개발 중에는 Mock, 배포 시에는 Real WebSocket 사용
 */
import type { ISignalingService } from './types';
import { MockSignalingService } from './MockSignalingService';
import { WebSocketSignalingService } from './WebSocketSignalingService';

/**
 * 시그널링 서비스 생성
 * 
 * @returns ISignalingService - Mock 또는 WebSocket 구현체
 * 
 * 사용 예시:
 * ```ts
 * const signalingService = createSignalingService();
 * await signalingService.connect('room-123', 'user-456');
 * ```
 */
export const createSignalingService = (): ISignalingService => {
  const useMock = import.meta.env.VITE_USE_MOCK_SIGNALING === 'true';

  if (useMock) {
    console.log('🎭 [Signaling Factory] Mock 시그널링 서비스 사용');
    return new MockSignalingService();
  }

  console.log('🌐 [Signaling Factory] WebSocket 시그널링 서비스 사용');
  return new WebSocketSignalingService();
};

/**
 * 특정 타입의 시그널링 서비스 강제 생성 (테스트용)
 */
export const createMockSignalingService = (): ISignalingService => {
  return new MockSignalingService();
};

export const createWebSocketSignalingService = (): ISignalingService => {
  return new WebSocketSignalingService();
};
