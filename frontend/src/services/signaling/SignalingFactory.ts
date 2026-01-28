import type { ISignalingService } from "./types";
import { MockSignalingService } from "./MockSignalingService";
import { WebSocketSignalingService } from "./WebSocketSignalingService";

/**
 * 시그널링 서비스 팩토리
 * - 환경 변수에 따라 Mock 또는 실제 WebSocket 서비스 생성
 */
export class SignalingFactory {
  /**
   * 시그널링 서비스 인스턴스 생성
   */
  static create(): ISignalingService {
    const useMock = import.meta.env.VITE_USE_MOCK_SIGNALING === "true";

    if (useMock) {
      console.log("🎭 [Factory] Mock 시그널링 서비스 사용");
      return new MockSignalingService();
    } else {
      console.log("🌐 [Factory] 실제 WebSocket 시그널링 서비스 사용");
      return new WebSocketSignalingService();
    }
  }
}
