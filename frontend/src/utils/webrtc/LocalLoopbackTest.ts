/**
 * 로컬 Loopback 테스트
 * - 같은 브라우저에서 2개의 PeerConnection을 만들어 연결
 * - 시그널링 서버 없이 WebRTC 동작 검증
 * - 송신 스트림 → WebRTC → 수신 스트림 확인
 */

import { PeerConnection } from './PeerConnection';

export class LocalLoopbackTest {
  private pc1: PeerConnection;
  private pc2: PeerConnection;

  constructor() {
    this.pc1 = new PeerConnection();
    this.pc2 = new PeerConnection();

    // ICE Candidate 교환 (시그널링 없이 직접 연결)
    this.pc1.onIceCandidate((candidate) => {
      console.log('[Loopback] PC1 → PC2 ICE Candidate');
      this.pc2.addIceCandidate(candidate);
    });

    this.pc2.onIceCandidate((candidate) => {
      console.log('[Loopback] PC2 → PC1 ICE Candidate');
      this.pc1.addIceCandidate(candidate);
    });

    // 연결 상태 추적
    this.pc1.onConnectionStateChange((state) => {
      console.log('[Loopback] PC1 connection state:', state);
    });

    this.pc2.onConnectionStateChange((state) => {
      console.log('[Loopback] PC2 connection state:', state);
    });
  }

  /**
   * Loopback 테스트 시작
   * @param localStream - 송신할 로컬 스트림
   * @returns 수신된 원격 스트림
   */
  async startTest(localStream: MediaStream): Promise<MediaStream> {
    console.log('[Loopback] 테스트 시작');

    // PC1에 로컬 스트림 추가
    this.pc1.addStream(localStream);

    // PC2에서 스트림 수신 대기
    const remoteStreamPromise = new Promise<MediaStream>((resolve) => {
      this.pc2.onTrack((stream) => {
        console.log('[Loopback] PC2가 스트림 수신');
        resolve(stream);
      });
    });

    // Offer/Answer 교환
    const offer = await this.pc1.createOffer();
    await this.pc2.setRemoteDescription(offer);

    const answer = await this.pc2.createAnswer();
    await this.pc1.setRemoteDescription(answer);

    console.log('[Loopback] Offer/Answer 교환 완료');

    // 수신 스트림 반환
    return remoteStreamPromise;
  }

  /**
   * 연결 통계 조회
   */
  async getStats() {
    const stats1 = await this.pc1.getStats();
    const stats2 = await this.pc2.getStats();

    return {
      pc1: stats1,
      pc2: stats2,
    };
  }

  /**
   * 테스트 종료
   */
  close() {
    this.pc1.close();
    this.pc2.close();
    console.log('[Loopback] 테스트 종료');
  }
}
