/**
 * Mock 시그널링 서비스
 * - 백엔드 서버 없이 프론트엔드 개발 가능
 * - 콘솔 로깅으로 메시지 흐름 확인
 * - 가상 Peer 시뮬레이션
 */
import type { ISignalingService, SignalingMessage } from "./types";

export class MockSignalingService implements ISignalingService {
  private connected: boolean = false;

  private messageCallbacks: ((msg: SignalingMessage) => void)[] = [];
  private joinCallbacks: ((peerId: string) => void)[] = [];
  private leaveCallbacks: ((peerId: string) => void)[] = [];

  async connect(roomId: string, userId: string): Promise<void> {
    console.log(`🔌 [Mock Signaling] 연결 중...`);
    console.log(`   Room: ${roomId}, User: ${userId}`);

    this.connected = true;

    console.log(`✅ [Mock Signaling] 연결 완료`);

    // 2초 후 가상의 peer가 참가한 것처럼 시뮬레이션
    setTimeout(() => {
      const mockPeerId = "mock-peer-001";
      console.log(`👤 [Mock Signaling] 가상 Peer 참가: ${mockPeerId}`);
      this.joinCallbacks.forEach((cb) => cb(mockPeerId));
    }, 2000);

    // 10초 후 또 다른 peer 참가 시뮬레이션
    setTimeout(() => {
      const mockPeerId = "mock-peer-002";
      console.log(`👤 [Mock Signaling] 가상 Peer 참가: ${mockPeerId}`);
      this.joinCallbacks.forEach((cb) => cb(mockPeerId));
    }, 5000);
  }

  disconnect(): void {
    console.log(`🔌 [Mock Signaling] 연결 종료`);
    this.connected = false;
    this.messageCallbacks = [];
    this.joinCallbacks = [];
    this.leaveCallbacks = [];
  }

  sendOffer(targetId: string, offer: RTCSessionDescriptionInit): void {
    console.log(`📤 [Mock Signaling] Offer 전송`);
    console.log(`   To: ${targetId}`);
    console.log(`   SDP:`, offer.sdp?.substring(0, 100) + "...");

    // Mock: 실제로는 WebSocket으로 전송되어야 함
    // 현재는 콘솔에만 출력
  }

  sendAnswer(targetId: string, answer: RTCSessionDescriptionInit): void {
    console.log(`📤 [Mock Signaling] Answer 전송`);
    console.log(`   To: ${targetId}`);
    console.log(`   SDP:`, answer.sdp?.substring(0, 100) + "...");
  }

  sendIceCandidate(targetId: string, candidate: RTCIceCandidateInit): void {
    console.log(`📤 [Mock Signaling] ICE Candidate 전송`);
    console.log(`   To: ${targetId}`);
    console.log(`   Candidate:`, candidate.candidate?.substring(0, 50) + "...");
  }

  onMessage(callback: (message: SignalingMessage) => void): void {
    this.messageCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] 메시지 콜백 등록됨`);
  }

  onPeerJoin(callback: (peerId: string) => void): void {
    this.joinCallbacks.push(callback);
    console.log(`👋 [Mock Signaling] Peer 참가 콜백 등록됨`);
  }

  onPeerLeave(callback: (peerId: string) => void): void {
    this.leaveCallbacks.push(callback);
    console.log(`👋 [Mock Signaling] Peer 퇴장 콜백 등록됨`);
  }

  isConnected(): boolean {
    return this.connected;
  }

  // 테스트용 유틸리티 메서드
  /**
   * 외부에서 가상 메시지를 주입할 수 있는 메서드 (디버깅용)
   */
  simulateMessage(message: SignalingMessage): void {
    console.log(`🧪 [Mock Signaling] 가상 메시지 주입:`, message);
    this.messageCallbacks.forEach((cb) => cb(message));
  }

  /**
   * 가상 Peer 퇴장 시뮬레이션
   */
  simulatePeerLeave(peerId: string): void {
    console.log(`👋 [Mock Signaling] 가상 Peer 퇴장: ${peerId}`);
    this.leaveCallbacks.forEach((cb) => cb(peerId));
  }
}
