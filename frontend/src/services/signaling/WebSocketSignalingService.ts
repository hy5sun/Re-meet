/**
 * 실제 WebSocket 시그널링 서비스
 * 
 * ⚠️ TODO: 백엔드 시그널링 서버 명세 확정 후 구현
 * 
 * 백엔드 명세 필요 정보:
 * 1. WebSocket 엔드포인트 URL
 * 2. 메시지 포맷 (JSON 구조)
 * 3. 인증 방식 (Token, Query Params 등)
 * 4. 재연결 정책
 */
import type { ISignalingService, SignalingMessage } from './types';

export class WebSocketSignalingService implements ISignalingService {
  private ws: WebSocket | null = null;
  private connected: boolean = false;
  private roomId: string = '';
  private userId: string = '';

  private messageCallbacks: ((msg: SignalingMessage) => void)[] = [];
  private joinCallbacks: ((peerId: string) => void)[] = [];
  private leaveCallbacks: ((peerId: string) => void)[] = [];

  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  async connect(roomId: string, userId: string): Promise<void> {
    this.roomId = roomId;
    this.userId = userId;

    return new Promise((resolve, reject) => {
      try {
        // TODO: 백엔드 명세에 맞게 URL 수정
        const wsUrl = `${import.meta.env.VITE_SIGNALING_URL}?room=${roomId}&user=${userId}`;
        console.log(`🔌 [WebSocket] 연결 시도: ${wsUrl}`);

        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log(`✅ [WebSocket] 연결 성공`);
          this.connected = true;
          this.reconnectAttempts = 0;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            // TODO: 백엔드 메시지 포맷에 맞게 파싱
            const message: SignalingMessage = JSON.parse(event.data);
            console.log(`📨 [WebSocket] 메시지 수신:`, message);

            // 메시지 타입별 처리
            if (message.type === 'join') {
              this.joinCallbacks.forEach(cb => cb(message.senderId));
            } else if (message.type === 'leave') {
              this.leaveCallbacks.forEach(cb => cb(message.senderId));
            }

            this.messageCallbacks.forEach(cb => cb(message));
          } catch (error) {
            console.error(`❌ [WebSocket] 메시지 파싱 실패:`, error);
          }
        };

        this.ws.onerror = (error) => {
          console.error(`❌ [WebSocket] 에러:`, error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log(`🔌 [WebSocket] 연결 종료`);
          this.connected = false;
          this.handleReconnect();
        };
      } catch (error) {
        console.error(`❌ [WebSocket] 연결 실패:`, error);
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.messageCallbacks = [];
    this.joinCallbacks = [];
    this.leaveCallbacks = [];
  }

  sendOffer(targetId: string, offer: RTCSessionDescriptionInit): void {
    // TODO: 백엔드 메시지 포맷에 맞게 수정
    const message: SignalingMessage = {
      type: 'offer',
      senderId: this.userId,
      targetId,
      payload: { sdp: offer },
      timestamp: Date.now(),
    };
    this.send(message);
  }

  sendAnswer(targetId: string, answer: RTCSessionDescriptionInit): void {
    // TODO: 백엔드 메시지 포맷에 맞게 수정
    const message: SignalingMessage = {
      type: 'answer',
      senderId: this.userId,
      targetId,
      payload: { sdp: answer },
      timestamp: Date.now(),
    };
    this.send(message);
  }

  sendIceCandidate(targetId: string, candidate: RTCIceCandidateInit): void {
    // TODO: 백엔드 메시지 포맷에 맞게 수정
    const message: SignalingMessage = {
      type: 'ice-candidate',
      senderId: this.userId,
      targetId,
      payload: { candidate },
      timestamp: Date.now(),
    };
    this.send(message);
  }

  onMessage(callback: (message: SignalingMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  onPeerJoin(callback: (peerId: string) => void): void {
    this.joinCallbacks.push(callback);
  }

  onPeerLeave(callback: (peerId: string) => void): void {
    this.leaveCallbacks.push(callback);
  }

  isConnected(): boolean {
    return this.connected && this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * 메시지 전송 (내부 메서드)
   */
  private send(message: SignalingMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error(`❌ [WebSocket] 연결되지 않음. 메시지 전송 실패`);
      return;
    }

    try {
      // TODO: 백엔드 메시지 포맷에 맞게 변환
      this.ws.send(JSON.stringify(message));
      console.log(`📤 [WebSocket] 메시지 전송:`, message.type);
    } catch (error) {
      console.error(`❌ [WebSocket] 메시지 전송 실패:`, error);
    }
  }

  /**
   * 재연결 처리
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error(`❌ [WebSocket] 재연결 시도 횟수 초과`);
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
    
    console.log(`🔄 [WebSocket] ${delay}ms 후 재연결 시도 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      this.connect(this.roomId, this.userId).catch(error => {
        console.error(`❌ [WebSocket] 재연결 실패:`, error);
      });
    }, delay);
  }
}
