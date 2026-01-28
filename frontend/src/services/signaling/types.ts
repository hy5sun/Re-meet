/**
 * 시그널링 메시지 타입 정의
 */
export interface SignalingMessage {
  type: "offer" | "answer" | "ice-candidate" | "join" | "leave" | "peer-list";
  senderId: string;
  targetId?: string;
  payload: any;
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

// WebRTC Signal 메시지 (백엔드 형식)
export interface SignalMessage {
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: any;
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
  /**
   * 시그널링 서버에 연결 (Socket.IO join)
   * @param roomCode - 참가할 방 코드 (6자리)
   * @param userId - 사용자 UUID
   * @param nickname - 사용자 닉네임
   */
  connect(roomCode: string, userId: string, nickname: string): Promise<void>;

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
   * 연결 상태 확인
   */
  isConnected(): boolean;
}
