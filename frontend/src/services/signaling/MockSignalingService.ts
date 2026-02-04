/**
 * Mock 시그널링 서비스
 * - 백엔드 서버 없이 프론트엔드 개발 가능
 * - 콘솔 로깅으로 메시지 흐름 확인
 * - 가상 Peer 시뮬레이션
 */
import type {
  ISignalingService,
  SignalingMessage,
  MoveUpdated,
  ReadyUpdated,
  ZIndexUpdated,
  LayerInfo,
  JoinAckResponse,
  UserDisconnectedEvent,
  UserReconnectedEvent,
  UserKickedEvent,
} from "./types";

export class MockSignalingService implements ISignalingService {
  private connected: boolean = false;

  private messageCallbacks: ((msg: SignalingMessage) => void)[] = [];
  private joinCallbacks: ((peerId: string, nickname: string) => void)[] = [];
  private leaveCallbacks: ((peerId: string) => void)[] = [];
  private moveCallbacks: ((data: MoveUpdated) => void)[] = [];
  private readyCallbacks: ((data: ReadyUpdated) => void)[] = [];
  private zIndexCallbacks: ((data: ZIndexUpdated) => void)[] = [];
  private userDisconnectedCallbacks: ((data: UserDisconnectedEvent) => void)[] = [];
  private userReconnectedCallbacks: ((data: UserReconnectedEvent) => void)[] = [];
  private userKickedCallbacks: ((data: UserKickedEvent) => void)[] = [];

  async connect(
    roomCode: string,
    userId: string,
    nickname: string,
  ): Promise<JoinAckResponse> {
    console.log(`🔌 [Mock Signaling] 연결 중...`);
    console.log(`   Room: ${roomCode}, User: ${userId}, Nickname: ${nickname}`);

    this.connected = true;

    console.log(`✅ [Mock Signaling] 연결 완료`);

    // 2초 후 가상의 peer가 참가한 것처럼 시뮬레이션
    setTimeout(() => {
      const mockPeerId = "mock-peer-001";
      const mockNickname = "Mock User 1";
      console.log(
        `👤 [Mock Signaling] 가상 Peer 참가: ${mockPeerId} (${mockNickname})`,
      );
      this.joinCallbacks.forEach((cb) => cb(mockPeerId, mockNickname));
    }, 2000);

    // 5초 후 또 다른 peer 참가 시뮬레이션
    setTimeout(() => {
      const mockPeerId = "mock-peer-002";
      const mockNickname = "Mock User 2";
      console.log(
        `👤 [Mock Signaling] 가상 Peer 참가: ${mockPeerId} (${mockNickname})`,
      );
      this.joinCallbacks.forEach((cb) => cb(mockPeerId, mockNickname));
    }, 5000);

    return {
      success: true,
      message: "Mock 연결 성공",
      participants: [],
    };
  }

  disconnect(): void {
    console.log(`🔌 [Mock Signaling] 연결 종료`);
    this.connected = false;
    this.messageCallbacks = [];
    this.joinCallbacks = [];
    this.leaveCallbacks = [];
    this.moveCallbacks = [];
    this.readyCallbacks = [];
    this.zIndexCallbacks = [];
  }

  sendOffer(targetId: string, offer: RTCSessionDescriptionInit): void {
    console.log(`📤 [Mock Signaling] Offer 전송`);
    console.log(`   To: ${targetId}`);
    console.log(`   SDP:`, offer.sdp?.substring(0, 100) + "...");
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

  sendMove(x: number, y: number): void {
    console.log(`📤 [Mock Signaling] Move 전송: (${x}, ${y})`);
  }

  sendReady(ready: boolean): void {
    console.log(`📤 [Mock Signaling] Ready 전송: ${ready}`);
  }

  sendZIndex(layers: LayerInfo[]): void {
    console.log(`📤 [Mock Signaling] Z-Index 전송:`, layers);
  }

  onMessage(callback: (message: SignalingMessage) => void): void {
    this.messageCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] 메시지 콜백 등록됨`);
  }

  onPeerJoin(callback: (peerId: string, nickname: string) => void): void {
    this.joinCallbacks.push(callback);
    console.log(`👋 [Mock Signaling] Peer 참가 콜백 등록됨`);
  }

  onPeerLeave(callback: (peerId: string) => void): void {
    this.leaveCallbacks.push(callback);
    console.log(`👋 [Mock Signaling] Peer 퇴장 콜백 등록됨`);
  }

  onMove(callback: (data: MoveUpdated) => void): void {
    this.moveCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] Move 콜백 등록됨`);
  }

  onReady(callback: (data: ReadyUpdated) => void): void {
    this.readyCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] Ready 콜백 등록됨`);
  }

  onZIndex(callback: (data: ZIndexUpdated) => void): void {
    this.zIndexCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] Z-Index 콜백 등록됨`);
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

  // ==================== 신규 필수 메서드 구현 ====================

  sendKick(
    targetUserId: string,
    callback?: (ack: { success: boolean; reason?: string; message?: string }) => void,
  ): void {
    console.log(`📤 [Mock Signaling] Kick 전송: ${targetUserId}`);
    if (callback) {
      callback({ success: true, message: "Mock kick 성공" });
    }
  }

  onUserDisconnected(callback: (data: UserDisconnectedEvent) => void): void {
    this.userDisconnectedCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] UserDisconnected 콜백 등록됨`);
  }

  onUserReconnected(callback: (data: UserReconnectedEvent) => void): void {
    this.userReconnectedCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] UserReconnected 콜백 등록됨`);
  }

  onUserKicked(callback: (data: UserKickedEvent) => void): void {
    this.userKickedCallbacks.push(callback);
    console.log(`📨 [Mock Signaling] UserKicked 콜백 등록됨`);
  }

  sendToAll(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    console.log(`📤 [Mock Signaling] SendToAll: ${eventType}`, { roomCode, senderId, payload });
  }

  sendToOthers(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    console.log(`📤 [Mock Signaling] SendToOthers: ${eventType}`, { roomCode, senderId, payload });
  }

  sendToUser(
    targetId: string,
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    console.log(`📤 [Mock Signaling] SendToUser: ${eventType} -> ${targetId}`, { roomCode, senderId, payload });
  }
}
