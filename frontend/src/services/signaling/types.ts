/**
 * 시그널링 메시지 타입 정의
 */
export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave' | 'peer-list';
  senderId: string;
  targetId?: string;
  payload: any;
  timestamp?: number;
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
   * 시그널링 서버에 연결
   * @param roomId - 참가할 방 ID
   * @param userId - 사용자 ID
   */
  connect(roomId: string, userId: string): Promise<void>;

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
   * 시그널링 메시지 수신 시 콜백 등록
   * @param callback - 메시지 처리 콜백
   */
  onMessage(callback: (message: SignalingMessage) => void): void;

  /**
   * 새로운 Peer 참가 시 콜백 등록
   * @param callback - Peer ID 전달
   */
  onPeerJoin(callback: (peerId: string) => void): void;

  /**
   * Peer 퇴장 시 콜백 등록
   * @param callback - Peer ID 전달
   */
  onPeerLeave(callback: (peerId: string) => void): void;

  /**
   * 연결 상태 확인
   */
  isConnected(): boolean;
}
