/**
 * Socket.IO 기반 시그널링 서비스
 *
 * 백엔드: netty-socketio 2.0.11
 * URL: http://{host}:8092/ws-signaling
 * 네임스페이스: /ws-signaling
 */
import { io, Socket } from "socket.io-client";
import type {
  ISignalingService,
  SignalingMessage,
  JoinRoomRequest,
  SignalMessage,
  MoveRequest,
  MoveUpdated,
  ReadyRequest,
  ReadyUpdated,
  ZIndexRequest,
  ZIndexUpdated,
  LayerInfo,
} from "./types";

export class WebSocketSignalingService implements ISignalingService {
  private socket: Socket | null = null;
  private connected: boolean = false;
  private roomCode: string = "";
  private userId: string = "";
  private nickname: string = "";

  private messageCallbacks: ((msg: SignalingMessage) => void)[] = [];
  private joinCallbacks: ((peerId: string, nickname: string) => void)[] = [];
  private leaveCallbacks: ((peerId: string) => void)[] = [];
  private moveCallbacks: ((data: MoveUpdated) => void)[] = [];
  private readyCallbacks: ((data: ReadyUpdated) => void)[] = [];
  private zIndexCallbacks: ((data: ZIndexUpdated) => void)[] = [];

  async connect(
    roomCode: string,
    userId: string,
    nickname: string,
  ): Promise<void> {
    this.roomCode = roomCode;
    this.userId = userId;
    this.nickname = nickname;

    return new Promise((resolve, reject) => {
      try {
        const signalingUrl =
          import.meta.env.VITE_SIGNALING_URL ||
           `${window.location.origin}/ws-signaling`;
        console.log(`🔌 [Socket.IO] 연결 시도: ${signalingUrl}`);

        this.socket = io(signalingUrl, {
          transports: ["websocket", "polling"],
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
        });

        // 연결 이벤트
        this.socket.on("connect", () => {
          console.log(
            `✅ [Socket.IO] 연결 성공 (Socket ID: ${this.socket?.id})`,
          );
          this.connected = true;

          // 방 입장
          const joinData: JoinRoomRequest = {
            roomCode: this.roomCode,
            userId: this.userId,
            nickname: this.nickname,
          };
          console.log(`📤 [Socket.IO] join 전송:`, joinData);
          this.socket?.emit("join", joinData);
        });

        this.socket.on("disconnect", (reason) => {
          console.log(`🔌 [Socket.IO] 연결 종료:`, reason);
          this.connected = false;
        });

        this.socket.on("connect_error", (error) => {
          console.error(`❌ [Socket.IO] 연결 에러:`, error);
          reject(error);
        });

        // user-joined 이벤트 (새 유저 입장)
        this.socket.on("user-joined", (data: JoinRoomRequest) => {
          console.log(`📨 [Socket.IO] user-joined:`, data);

          // 자신이 아닌 경우만 처리
          if (data.userId !== this.userId) {
            this.joinCallbacks.forEach((cb) => cb(data.userId, data.nickname));
          } else {
            // 자신의 join 성공 시 resolve
            resolve();
          }
        });

        // Offer 수신
        this.socket.on("offer", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] offer 수신:`, data);

          if (data.targetId === this.userId) {
            const message: SignalingMessage = {
              type: "offer",
              senderId: data.senderId,
              targetId: data.targetId,
              payload: data.payload,
            };
            this.messageCallbacks.forEach((cb) => cb(message));
          }
        });

        // Answer 수신
        this.socket.on("answer", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] answer 수신:`, data);

          if (data.targetId === this.userId) {
            const message: SignalingMessage = {
              type: "answer",
              senderId: data.senderId,
              targetId: data.targetId,
              payload: data.payload,
            };
            this.messageCallbacks.forEach((cb) => cb(message));
          }
        });

        // ICE Candidate 수신
        this.socket.on("ice-candidate", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] ice-candidate 수신:`, data);

          if (data.targetId === this.userId) {
            const message: SignalingMessage = {
              type: "ice-candidate",
              senderId: data.senderId,
              targetId: data.targetId,
              payload: data.payload,
            };
            this.messageCallbacks.forEach((cb) => cb(message));
          }
        });

        // Move 수신
        this.socket.on("move-updated", (data: MoveUpdated) => {
          console.log(`📨 [Socket.IO] move-updated:`, data);
          this.moveCallbacks.forEach((cb) => cb(data));
        });

        // Ready 수신
        this.socket.on("ready-updated", (data: ReadyUpdated) => {
          console.log(`📨 [Socket.IO] ready-updated:`, data);
          this.readyCallbacks.forEach((cb) => cb(data));
        });

        // Z-Index 수신
        this.socket.on("z-index-updated", (data: ZIndexUpdated) => {
          console.log(`📨 [Socket.IO] z-index-updated:`, data);
          this.zIndexCallbacks.forEach((cb) => cb(data));
        });

        // 타임아웃 설정 (10초)
        setTimeout(() => {
          if (!this.connected) {
            reject(new Error("Socket.IO 연결 타임아웃"));
          }
        }, 10000);
      } catch (error) {
        console.error(`❌ [Socket.IO] 연결 실패:`, error);
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this.messageCallbacks = [];
    this.joinCallbacks = [];
    this.leaveCallbacks = [];
    this.moveCallbacks = [];
    this.readyCallbacks = [];
    this.zIndexCallbacks = [];
  }

  sendOffer(targetId: string, offer: RTCSessionDescriptionInit): void {
    const data: SignalMessage = {
      roomCode: this.roomCode,
      senderId: this.userId,
      targetId,
      payload: offer,
    };
    console.log(`📤 [Socket.IO] offer 전송:`, data);
    this.socket?.emit("offer", data);
  }

  sendAnswer(targetId: string, answer: RTCSessionDescriptionInit): void {
    const data: SignalMessage = {
      roomCode: this.roomCode,
      senderId: this.userId,
      targetId,
      payload: answer,
    };
    console.log(`📤 [Socket.IO] answer 전송:`, data);
    this.socket?.emit("answer", data);
  }

  sendIceCandidate(targetId: string, candidate: RTCIceCandidateInit): void {
    const data: SignalMessage = {
      roomCode: this.roomCode,
      senderId: this.userId,
      targetId,
      payload: {
        candidate: candidate.candidate,
        sdpMLineIndex: candidate.sdpMLineIndex,
        sdpMid: candidate.sdpMid,
      },
    };
    console.log(`📤 [Socket.IO] ice-candidate 전송:`, data);
    this.socket?.emit("ice-candidate", data);
  }

  sendMove(x: number, y: number): void {
    const data: MoveRequest = {
      roomCode: this.roomCode,
      userId: this.userId,
      x,
      y,
    };
    console.log(`📤 [Socket.IO] move 전송:`, data);
    this.socket?.emit("move", data);
  }

  sendReady(ready: boolean): void {
    const data: ReadyRequest = {
      roomCode: this.roomCode,
      userId: this.userId,
      ready,
    };
    console.log(`📤 [Socket.IO] ready 전송:`, data);
    this.socket?.emit("ready", data);
  }

  sendZIndex(layers: LayerInfo[]): void {
    const data: ZIndexRequest = {
      roomCode: this.roomCode,
      userId: this.userId,
      layers,
    };
    console.log(`📤 [Socket.IO] z-index 전송:`, data);
    this.socket?.emit("z-index", data);
  }

  onMessage(callback: (message: SignalingMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  onPeerJoin(callback: (peerId: string, nickname: string) => void): void {
    this.joinCallbacks.push(callback);
  }

  onPeerLeave(callback: (peerId: string) => void): void {
    this.leaveCallbacks.push(callback);
  }

  onMove(callback: (data: MoveUpdated) => void): void {
    this.moveCallbacks.push(callback);
  }

  onReady(callback: (data: ReadyUpdated) => void): void {
    this.readyCallbacks.push(callback);
  }

  onZIndex(callback: (data: ZIndexUpdated) => void): void {
    this.zIndexCallbacks.push(callback);
  }

  isConnected(): boolean {
    return this.connected;
  }
}
