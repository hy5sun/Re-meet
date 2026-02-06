/**
 * RTCPeerConnection 래퍼 클래스
 * - WebRTC Peer 연결 관리
 * - 메모리 누수 방지를 위한 콜백 정리
 */

export class PeerConnection {
  private pc: RTCPeerConnection;
  private trackCallbacks: ((stream: MediaStream) => void)[] = [];
  private iceCandidateCallbacks: ((candidate: RTCIceCandidateInit) => void)[] =
    [];
  private connectionStateCallbacks: ((
    state: RTCPeerConnectionState,
  ) => void)[] = [];

  constructor(config?: RTCConfiguration) {
    const defaultConfig: RTCConfiguration = {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    };

    this.pc = new RTCPeerConnection(config || defaultConfig);

    // ICE Candidate 이벤트
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.iceCandidateCallbacks.forEach((cb) =>
          cb(event.candidate!.toJSON()),
        );
      }
    };

    // Track 수신 이벤트
    this.pc.ontrack = (event) => {
      const stream = event.streams[0];
      if (stream) {
        this.trackCallbacks.forEach((cb) => cb(stream));
      }
    };

    // 연결 상태 변경 이벤트
    this.pc.onconnectionstatechange = () => {
      this.connectionStateCallbacks.forEach((cb) =>
        cb(this.pc.connectionState),
      );
    };
  }

  /**
   * Local Stream 트랙 추가
   */
  addTrack(track: MediaStreamTrack, stream: MediaStream): RTCRtpSender {
    return this.pc.addTrack(track, stream);
  }

  /**
   * Offer 생성
   */
  async createOffer(): Promise<RTCSessionDescriptionInit> {
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return offer;
  }

  /**
   * Answer 생성
   */
  async createAnswer(): Promise<RTCSessionDescriptionInit> {
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return answer;
  }

  /**
   * Remote Description 설정
   */
  async setRemoteDescription(
    description: RTCSessionDescriptionInit,
  ): Promise<void> {
    await this.pc.setRemoteDescription(new RTCSessionDescription(description));
  }

  /**
   * ICE Candidate 추가
   */
  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
  }

  /**
   * Track 수신 콜백 등록
   */
  onTrack(callback: (stream: MediaStream) => void): void {
    this.trackCallbacks.push(callback);
  }

  /**
   * ICE Candidate 콜백 등록
   */
  onIceCandidate(callback: (candidate: RTCIceCandidateInit) => void): void {
    this.iceCandidateCallbacks.push(callback);
  }

  /**
   * 연결 상태 변경 콜백 등록
   */
  onConnectionStateChange(
    callback: (state: RTCPeerConnectionState) => void,
  ): void {
    this.connectionStateCallbacks.push(callback);
  }

  /**
   * 연결 종료 및 리소스 정리
   */
  close(): void {
    this.pc.close();
    this.trackCallbacks = [];
    this.iceCandidateCallbacks = [];
    this.connectionStateCallbacks = [];
  }

  /**
   * 현재 연결 상태 반환
   */
  get connectionState(): RTCPeerConnectionState {
    return this.pc.connectionState;
  }

  /**
   * 비디오 트랙 교체 (배경 제거 스트림 전환용)
   */
  async replaceVideoTrack(newTrack: MediaStreamTrack): Promise<boolean> {
    const senders = this.pc.getSenders();
    const videoSender = senders.find((s) => s.track?.kind === "video");

    if (videoSender) {
      try {
        await videoSender.replaceTrack(newTrack);
        console.log("[PeerConnection] ✅ Video track replaced successfully");
        return true;
      } catch (error) {
        console.error("[PeerConnection] ❌ Failed to replace video track:", error);
        return false;
      }
    }

    console.warn("[PeerConnection] ⚠️ No video sender found to replace track");
    return false;
  }

  /**
   * RTCPeerConnection의 Senders 반환
   */
  getSenders(): RTCRtpSender[] {
    return this.pc.getSenders();
  }
}
