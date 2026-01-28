/**
 * RTCPeerConnection 래퍼 클래스
 * - WebRTC Peer 연결 관리
 * - Offer/Answer 생성 및 처리
 * - ICE Candidate 처리
 * - 연결 상태 추적
 */

export class PeerConnection {
  private pc: RTCPeerConnection;
  private onTrackCallbacks: ((stream: MediaStream) => void)[] = [];
  private onIceCandidateCallbacks: ((candidate: RTCIceCandidate) => void)[] =
    [];
  private onConnectionStateChangeCallbacks: ((
    state: RTCPeerConnectionState,
  ) => void)[] = [];

  constructor(config?: RTCConfiguration) {
    // STUN 서버 설정 (Google 공개 서버 사용)
    this.pc = new RTCPeerConnection(
      config || {
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
        ],
      },
    );

    this.setupEventListeners();
  }

  /**
   * 이벤트 리스너 설정
   */
  private setupEventListeners() {
    // Track 수신 (원격 스트림)
    this.pc.ontrack = (event) => {
      console.log("[PeerConnection] Track received:", event.streams[0]);
      this.onTrackCallbacks.forEach((cb) => cb(event.streams[0]));
    };

    // ICE Candidate 생성
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("[PeerConnection] ICE candidate generated");
        this.onIceCandidateCallbacks.forEach((cb) => cb(event.candidate!));
      }
    };

    // 연결 상태 변경
    this.pc.onconnectionstatechange = () => {
      console.log(
        "[PeerConnection] Connection state:",
        this.pc.connectionState,
      );
      this.onConnectionStateChangeCallbacks.forEach((cb) =>
        cb(this.pc.connectionState),
      );
    };

    // ICE 연결 상태 변경
    this.pc.oniceconnectionstatechange = () => {
      console.log(
        "[PeerConnection] ICE connection state:",
        this.pc.iceConnectionState,
      );
    };

    // ICE Gathering 상태 변경
    this.pc.onicegatheringstatechange = () => {
      console.log(
        "[PeerConnection] ICE gathering state:",
        this.pc.iceGatheringState,
      );
    };
  }

  /**
   * 로컬 스트림 추가
   */
  addStream(stream: MediaStream): void {
    stream.getTracks().forEach((track) => {
      this.pc.addTrack(track, stream);
      console.log("[PeerConnection] Track added:", track.kind);
    });
  }

  /**
   * Offer 생성
   */
  async createOffer(): Promise<RTCSessionDescriptionInit> {
    try {
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      console.log("[PeerConnection] Offer created");
      return offer;
    } catch (error) {
      console.error("[PeerConnection] Failed to create offer:", error);
      throw error;
    }
  }

  /**
   * Answer 생성
   */
  async createAnswer(): Promise<RTCSessionDescriptionInit> {
    try {
      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);
      console.log("[PeerConnection] Answer created");
      return answer;
    } catch (error) {
      console.error("[PeerConnection] Failed to create answer:", error);
      throw error;
    }
  }

  /**
   * Remote Description 설정
   */
  async setRemoteDescription(sdp: RTCSessionDescriptionInit): Promise<void> {
    try {
      await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
      console.log("[PeerConnection] Remote description set");
    } catch (error) {
      console.error(
        "[PeerConnection] Failed to set remote description:",
        error,
      );
      throw error;
    }
  }

  /**
   * ICE Candidate 추가
   */
  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      console.log("[PeerConnection] ICE candidate added");
    } catch (error) {
      console.error("[PeerConnection] Failed to add ICE candidate:", error);
      throw error;
    }
  }

  /**
   * Track 수신 콜백 등록
   */
  onTrack(callback: (stream: MediaStream) => void): void {
    this.onTrackCallbacks.push(callback);
  }

  /**
   * ICE Candidate 생성 콜백 등록
   */
  onIceCandidate(callback: (candidate: RTCIceCandidate) => void): void {
    this.onIceCandidateCallbacks.push(callback);
  }

  /**
   * 연결 상태 변경 콜백 등록
   */
  onConnectionStateChange(
    callback: (state: RTCPeerConnectionState) => void,
  ): void {
    this.onConnectionStateChangeCallbacks.push(callback);
  }

  /**
   * 연결 상태 조회
   */
  getConnectionState(): RTCPeerConnectionState {
    return this.pc.connectionState;
  }

  /**
   * ICE 연결 상태 조회
   */
  getIceConnectionState(): RTCIceConnectionState {
    return this.pc.iceConnectionState;
  }

  /**
   * 통계 정보 조회
   */
  async getStats(): Promise<RTCStatsReport> {
    return await this.pc.getStats();
  }

  /**
   * 연결 종료
   */
  close(): void {
    // 메모리 누수 방지: 콜백 배열 정리
    this.onTrackCallbacks = [];
    this.onIceCandidateCallbacks = [];
    this.onConnectionStateChangeCallbacks = [];

    this.pc.close();
    console.log("[PeerConnection] Connection closed");
  }

  /**
   * 네이티브 RTCPeerConnection 인스턴스 반환 (디버깅용)
   */
  getNative(): RTCPeerConnection {
    return this.pc;
  }
}
