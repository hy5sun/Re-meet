import type { ISignalingService } from "./types";
import { MockSignalingService } from "./MockSignalingService";
import { WebSocketSignalingService } from "./WebSocketSignalingService";

/**
 * 시그널링 서비스 팩토리 (싱글톤)
 * - 환경 변수에 따라 Mock 또는 실제 WebSocket 서비스 생성
 * - 기존 연결이 있으면 재사용하여 중복 연결 방지
 */
export class SignalingFactory {
  private static instance: ISignalingService | null = null;

  /**
   * 시그널링 서비스 인스턴스 생성 또는 반환
   * - 기존 인스턴스가 연결 중이면 재사용
   */
  static create(): ISignalingService {
    // 기존 인스턴스가 있고 연결 중이면 재사용
    if (this.instance && this.instance.isConnected()) {
      console.log("♻️ [Factory] 기존 시그널링 서비스 재사용");
      return this.instance;
    }

    const useMock = import.meta.env.VITE_USE_MOCK_SIGNALING === "true";

    if (useMock) {
      console.log("🎭 [Factory] Mock 시그널링 서비스 생성");
      this.instance = new MockSignalingService();
    } else {
      console.log("🌐 [Factory] WebSocket 시그널링 서비스 생성");
      this.instance = new WebSocketSignalingService();
    }

    return this.instance;
  }

  /**
   * 기존 인스턴스 초기화 (방 나갈 때 호출)
   */
  static reset(): void {
    if (this.instance) {
      console.log("🔄 [Factory] 시그널링 서비스 초기화");
      this.instance.disconnect();
      this.instance = null;
    }
  }

  /**
   * 현재 인스턴스 반환 (없으면 null)
   */
  static getInstance(): ISignalingService | null {
    return this.instance;
  }
}
