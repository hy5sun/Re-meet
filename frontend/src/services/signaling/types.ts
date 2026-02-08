// src/services/signaling/types.ts
/**
 * Cut 처리 시작 이벤트
 */
export interface CutProcessingEvent {
  status: "processing";
  message: string;
}

/**
 * Cut 처리 완료 이벤트
 */
export interface CutEnhancedEvent {
  status: "completed" | "failed";
  message: string;
  cutId?: string;
  cutIndex?: number;
  imageUrl?: string;
}

/**
 * join ack 응답 객체
 */
export interface JoinAckResponse {
  success: boolean;
  reason?: string; // 예: "room-full", "already-joined", "invalid-room", "not-waiting", "unauthorized"
  message?: string;
  participants?: UserJoinedEvent[];
  hostId?: string;
  currentStage?: string;
}

/**
 * user-joined 이벤트 payload (roomCode 제거)
 */
export interface UserJoinedEvent {
  userId: string;
  nickname: string;
}

/**
 * user-disconnected 이벤트 payload
 */
export interface UserDisconnectedEvent {
  userId: string;
  nickname: string;
  reason?: string; // "left", "timeout", "kicked", "error" 등
}

/**
 * user-reconnected 이벤트 payload
 */
export interface UserReconnectedEvent {
  userId: string;
  nickname: string;
}

/**
 * user-kicked 이벤트 payload
 */
export interface UserKickedEvent {
  userId: string; // 강퇴된 유저 id
  nickname: string;
  by: string; // 방장 id
  reason?: string;
}
import type { Socket } from "socket.io-client";

/**
 * 시그널링 메시지 타입 정의
 */
export interface SignalingMessage {
  type: "offer" | "answer" | "ice-candidate" | "join" | "leave" | "peer-list";
  senderId: string;
  targetId?: string;
  payload: unknown;
  timestamp?: number;
}

/**
 * Socket.IO 백엔드 이벤트 타입들
 */

// Join 관련
export interface JoinRoomRequest {
  roomCode: string;
  userId: string;
  nickname: string;
}

// Move 관련
export interface MoveRequest {
  roomCode: string;
  userId: string;
  x: number;
  y: number;
}

export interface MoveUpdated {
  roomCode: string;
  userId: string;
  x: number;
  y: number;
}

// Ready 관련
export interface ReadyRequest {
  roomCode: string;
  userId: string;
  ready: boolean;
}

export interface ReadyUpdated {
  roomCode: string;
  userId: string;
  ready: boolean;
}

// ✅ AI 레이어 이동/리사이즈 관련 (신규)
export interface AILayerRequest {
  roomCode: string;
  userId: string; // 방장 ID
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AILayerUpdated {
  roomCode: string;
  senderId: string;
  eventType: string;
  payload: {
    userId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex?: number;
  };
}

// ✅ 카운트다운 동기화 관련 (신규)
export interface CountdownStartRequest {
  roomCode: string;
  userId: string; // 방장 ID
}

export interface CountdownStarted {
  roomCode: string;
  userId: string; // 방장 ID
}

// Z-Index 관련
export interface LayerInfo {
  userId: string;
  type: "user" | "bg" | "ai";
  nickname?: string;
  zIndex: number;
}

export interface ZIndexRequest {
  roomCode: string;
  userId: string;
  layers: LayerInfo[];
}

export interface ZIndexUpdated {
  roomCode: string;
  userId: string;
  layers: LayerInfo[];
}

// ✅ 크기 조절 관련
export interface ResizeRequest {
  roomCode: string;
  userId: string;
  width: number;
  height: number;
}

export interface ResizeUpdated {
  roomCode: string;
  userId: string;
  width: number;
  height: number;
}

// WebRTC Signal 메시지 (백엔드 형식)
export interface SignalMessage {
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: unknown;
}

/**
 * Offer 메시지 페이로드
 */
export interface OfferPayload {
  sdp: RTCSessionDescriptionInit;
}

/**
 * Answer 메시지 페이로드
 */
export interface AnswerPayload {
  sdp: RTCSessionDescriptionInit;
}

/**
 * ICE Candidate 메시지 페이로드
 */
export interface IceCandidatePayload {
  candidate: RTCIceCandidateInit;
}

/**
 * Peer 목록 메시지 페이로드
 */
export interface PeerListPayload {
  peers: string[];
}

/**
 * 시그널링 서비스 인터페이스
 * - Mock과 실제 WebSocket 구현을 동일한 인터페이스로 추상화
 * - 백엔드 명세와 무관하게 프론트엔드 개발 가능
 */
export interface ISignalingService {
  socket?: Socket;
  /**
   * 시그널링 서버에 연결 (Socket.IO join)
   * @param roomCode - 참가할 방 코드 (6자리)
   * @param userId - 사용자 UUID
   * @param nickname - 사용자 닉네임
   */
  connect(
    roomCode: string,
    userId: string,
    nickname: string,
  ): Promise<JoinAckResponse>;

  /**
   * Cut 처리 시작 수신 콜백
   */
  onCutProcessing(callback: (data: CutProcessingEvent) => void): void;

  /**
   * Cut 처리 완료 수신 콜백
   */
  onCutEnhanced(callback: (data: CutEnhancedEvent) => void): void;

  /**
   * 시그널링 서버 연결 종료
   */
  disconnect(): void;

  /**
   * Offer 전송 (발신자 → 수신자)
   * @param targetId - 수신자 ID
   * @param offer - RTCSessionDescription (Offer)
   */
  sendOffer(targetId: string, offer: RTCSessionDescriptionInit): void;

  /**
   * Answer 전송 (수신자 → 발신자)
   * @param targetId - 발신자 ID
   * @param answer - RTCSessionDescription (Answer)
   */
  sendAnswer(targetId: string, answer: RTCSessionDescriptionInit): void;

  /**
   * ICE Candidate 전송
   * @param targetId - 대상 Peer ID
   * @param candidate - ICE Candidate
   */
  sendIceCandidate(targetId: string, candidate: RTCIceCandidateInit): void;

  /**
   * 위치 이동 전송
   * @param x - X 좌표
   * @param y - Y 좌표
   */
  sendMove(x: number, y: number): void;

  /**
   * 준비 상태 전송
   * @param ready - 준비 여부
   */
  sendReady(ready: boolean): void;

  /**
   * 레이어 순서 변경 전송
   * @param layers - 레이어 정보 배열
   */
  sendZIndex(layers: LayerInfo[]): void;

  /**
   * 강퇴 (방장만)
   */
  sendKick(
    targetUserId: string,
    callback?: (ack: {
      success: boolean;
      reason?: string;
      message?: string;
    }) => void,
  ): void;

  /**
   * ✅ AI 레이어 이동/리사이즈 전송 (방장만)
   */
  sendAILayer(id: string, x: number, y: number, width: number, height: number): void;

  /**
   * ✅ 카운트다운 시작 전송
   */
  sendCountdownStart(): void;

  /**
   * 신규 이벤트 리스너 등록
   */
  onUserDisconnected(callback: (data: UserDisconnectedEvent) => void): void;
  onUserReconnected(callback: (data: UserReconnectedEvent) => void): void;
  onUserKicked(callback: (data: UserKickedEvent) => void): void;

  /**
   * ✅ AI 레이어 업데이트 수신 콜백
   */
  onAILayerUpdate(callback: (data: AILayerUpdated) => void): void;

  /**
   * ✅ 카운트다운 시작 수신 콜백
   */
  onCountdownStart(callback: (data: CountdownStarted) => void): void;

  /**
   * 시그널링 메시지 수신 시 콜백 등록
   * @param callback - 메시지 처리 콜백
   */
  onMessage(callback: (message: SignalingMessage) => void): void;

  /**
   * 새로운 Peer 참가 시 콜백 등록
   * @param callback - Peer ID와 닉네임 전달
   */
  onPeerJoin(callback: (peerId: string, nickname: string) => void): void;

  /**
   * Peer 퇴장 시 콜백 등록
   * @param callback - Peer ID 전달
   */
  onPeerLeave(callback: (peerId: string) => void): void;

  /**
   * 위치 이동 수신 콜백
   */
  onMove(callback: (data: MoveUpdated) => void): void;

  /**
   * 준비 상태 수신 콜백
   */
  onReady(callback: (data: ReadyUpdated) => void): void;

  /**
   * 레이어 순서 변경 수신 콜백
   */
  onZIndex(callback: (data: ZIndexUpdated) => void): void;

  /**
   * ✅ 크기 조절 수신 콜백
   */
  onResize(callback: (data: ResizeUpdated) => void): void;

  /**
   * 연결 상태 확인
   */
  isConnected(): boolean;

  /**
   * 범용 이벤트
   */
  sendToAll(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void;
  sendToOthers(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void;
  sendToUser(
    targetId: string,
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void;
}
