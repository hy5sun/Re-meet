// src/services/signaling/WebSocketSignalingService.ts
/**
 * Socket.IO 기반 시그널링 서비스
 *
 * 백엔드: netty-socketio 2.0.11
 * URL: http://{host}:8092/ws-signaling
 * 네임스페이스: /ws-signaling
 */
import { io, Socket } from "socket.io-client";
import { useSessionStore } from "@/stores/useSessionStore";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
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
  JoinAckResponse,
  UserJoinedEvent,
  UserDisconnectedEvent,
  UserReconnectedEvent,
  UserKickedEvent,
  CutProcessingEvent,
  CutEnhancedEvent,
  AILayerRequest,
  AILayerUpdated,
  CountdownStartRequest,
  CountdownStarted,
  ResizeUpdated,
} from "./types";

export class WebSocketSignalingService implements ISignalingService {
  private _socket: Socket | null = null;
  private connected: boolean = false;
  private hasJoined: boolean = false; // 중복 join 방지
  private roomCode: string = "";
  private userId: string = "";
  private nickname: string = "";

  private messageCallbacks: ((msg: SignalingMessage) => void)[] = [];
  private joinCallbacks: ((peerId: string, nickname: string) => void)[] = [];
  private leaveCallbacks: ((peerId: string) => void)[] = [];
  private userDisconnectedCallbacks: ((data: UserDisconnectedEvent) => void)[] = [];
  private userReconnectedCallbacks: ((data: UserReconnectedEvent) => void)[] = [];
  private userKickedCallbacks: ((data: UserKickedEvent) => void)[] = [];
  private moveCallbacks: ((data: MoveUpdated) => void)[] = [];
  private readyCallbacks: ((data: ReadyUpdated) => void)[] = [];
  private zIndexCallbacks: ((data: ZIndexUpdated) => void)[] = [];
  // ✅ Cut 이벤트 콜백 추가
  private cutProcessingCallbacks: ((data: CutProcessingEvent) => void)[] = [];
  private cutEnhancedCallbacks: ((data: CutEnhancedEvent) => void)[] = [];
  // ✅ AI 레이어 콜백 추가
  private aiLayerUpdateCallbacks: ((data: AILayerUpdated) => void)[] = [];
  // ✅ 카운트다운 콜백 추가
  private countdownStartCallbacks: ((data: CountdownStarted) => void)[] = [];
  // ✅ 크기 조절 콜백 추가
  private resizeCallbacks: ((data: ResizeUpdated) => void)[] = [];

  get socket(): Socket | undefined {
    return this._socket ?? undefined;
  }

  /**
   * connect: join emit 시 콜백(ack) 객체 처리, 신규 이벤트 리스너 추가
   */
  async connect(
    roomCode: string,
    userId: string,
    nickname: string,
  ): Promise<JoinAckResponse> {
    this.roomCode = roomCode;
    this.userId = userId;
    this.nickname = nickname;

    return new Promise((resolve, reject) => {
      try {
        const signalingUrl =
          import.meta.env.VITE_SIGNALING_URL ||
          `${window.location.origin}/ws-signaling`;

        console.log(`🔌 [Socket.IO] 연결 시도: ${signalingUrl}`);

        this._socket = io(signalingUrl, {
          // polling → websocket 순서로 시도
          transports: ["polling", "websocket"],

          // ❌ forceNew 제거: 기존 연결 재사용하여 중복 연결 방지
          // forceNew: true,

          // 타임아웃 설정
          timeout: 10000,

          // CORS 설정
          withCredentials: false,
          autoConnect: true,

          // 재연결 설정 추가
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
        });

        // ✅ 에러 핸들러 추가 (connect 이벤트 전에 등록)
        this._socket.on("connect_error", (error) => {
          console.error(`❌ [Socket.IO] 연결 에러:`, error);
          reject(new Error(`WebSocket 연결 실패: ${error.message}`));
        });

        this._socket.on("connect_timeout", () => {
          console.error(`⏰ [Socket.IO] 연결 타임아웃`);
          reject(new Error("WebSocket 연결 타임아웃"));
        });

        this._socket.on("error", (error) => {
          console.error(`❌ [Socket.IO] 일반 에러:`, error);
        });

        // ============================================
        // 소켓 이벤트 리스너 등록 (소켓 생성 직후 1회만)
        // 재연결 시에도 중복 등록되지 않음
        // ============================================

        // user-joined 이벤트
        this._socket.on("user-joined", (data: UserJoinedEvent) => {
          console.log(`📨 [Socket.IO] user-joined:`, data);
          this.joinCallbacks.forEach((cb) => cb(data.userId, data.nickname));
        });

        // user-disconnected 이벤트
        this._socket.on(
          "user-disconnected",
          (data: UserDisconnectedEvent) => {
            console.log(`📨 [Socket.IO] user-disconnected:`, data);
            this.userDisconnectedCallbacks.forEach((cb) => cb(data));
          },
        );

        // user-reconnected 이벤트
        this._socket.on(
          "user-reconnected",
          (data: UserReconnectedEvent) => {
            console.log(`📨 [Socket.IO] user-reconnected:`, data);
            this.userReconnectedCallbacks.forEach((cb) => cb(data));
          },
        );

        // user-kicked 이벤트
        this._socket.on("user-kicked", (data: UserKickedEvent) => {
          console.log(`📨 [Socket.IO] user-kicked:`, data);
          this.userKickedCallbacks.forEach((cb) => cb(data));
        });

        // ✅ Cut 처리 시작 이벤트 (화질 향상 시작)
        this._socket.on("cut-processing", (data: CutProcessingEvent) => {
          console.log(`📨 [Socket.IO] cut-processing 수신 - 화질 향상 처리 시작:`, data);
          this.cutProcessingCallbacks.forEach((cb) => cb(data));
        });

        // ✅ Cut 처리 완료 이벤트 (화질 향상 완료)
        this._socket.on("cut-enhanced", (data: CutEnhancedEvent) => {
          console.log(`📨 [Socket.IO] cut-enhanced 수신 - 화질 향상 완료:`, data);
          console.log(`📨 [Socket.IO] 향상된 이미지 URL:`, data.enhancedUrl || data);
          this.cutEnhancedCallbacks.forEach((cb) => cb(data));
        });

        // ✅ AI 레이어 업데이트 이벤트
        this._socket.on("ai-layer-updated", (data: AILayerUpdated) => {
          console.log(`📨 [Socket.IO] ai-layer-updated:`, data);
          this.aiLayerUpdateCallbacks.forEach((cb) => cb(data));
        });

        // ✅ 카운트다운 시작 이벤트
        // 플로우 1단계: 방장이 촬영 시작 → 다른 참가자에게 카운트다운 전파
        this._socket.on("countdown-started", (data: CountdownStarted) => {
          console.log(`📨 [Socket.IO] countdown-started 수신 (플로우 STEP 1 - 참가자 측):`, data);
          console.log(`📨 [Socket.IO] 카운트다운 시작됨 - 촬영 준비`);
          this.countdownStartCallbacks.forEach((cb) => cb(data));
        });

        // ✅ 크기 조절 이벤트
        this._socket.on("resize-updated", (data: ResizeUpdated) => {
          console.log(`📨 [Socket.IO] resize-updated:`, data);
          this.resizeCallbacks.forEach((cb) => cb(data));
        });

        // Offer 수신
        this._socket.on("offer", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] offer 수신:`, data);
          console.log(`📨 [Socket.IO] offer 대상 확인: targetId=${data.targetId}, myUserId=${this.userId}, match=${data.targetId === this.userId}`);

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
        this._socket.on("answer", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] answer 수신:`, data);
          console.log(`📨 [Socket.IO] answer 대상 확인: targetId=${data.targetId}, myUserId=${this.userId}, match=${data.targetId === this.userId}`);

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
        this._socket.on("ice-candidate", (data: SignalMessage) => {
          console.log(`📨 [Socket.IO] ice-candidate 수신:`, data);
          console.log(`📨 [Socket.IO] ice-candidate 대상 확인: targetId=${data.targetId}, myUserId=${this.userId}, match=${data.targetId === this.userId}`);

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
        this._socket.on("move-updated", (data: MoveUpdated) => {
          console.log(`📨 [Socket.IO] move-updated:`, data);
          this.moveCallbacks.forEach((cb) => cb(data));
        });

        // Ready 수신
        this._socket.on("ready-updated", (data: ReadyUpdated) => {
          console.log(`📨 [Socket.IO] ready-updated:`, data);
          this.readyCallbacks.forEach((cb) => cb(data));
        });

        // Z-Index 수신
        this._socket.on("z-index-updated", (data: ZIndexUpdated) => {
          console.log(`📨 [Socket.IO] z-index-updated:`, data);
          this.zIndexCallbacks.forEach((cb) => cb(data));
        });

        // stage-change 이벤트 - 방장이 페이지 전환 시 다른 참가자에게 전파
        this._socket.on("stage-change", (data) => {
          console.log(`📨 [Socket.IO] stage-change 수신 (참가자 측):`, data);
          const { stage } = data.payload || {};
          console.log(`📨 [Socket.IO] 페이지 전환 요청됨: ${stage}`);
          if (stage) {
            useSessionStore.getState().setStage(stage);
          }
        });

        // ✅ photo-captured 이벤트 (촬영 완료 후 이미지 URL 수신)
        // 플로우 3단계: 다른 참가자가 방장으로부터 이미지 URL 수신
        this._socket.on("photo-captured", (data) => {
          console.log(`📨 [Socket.IO] photo-captured 수신 (플로우 STEP 3 - 참가자 측):`, data);
          const { imageUrl, cutId, cutIndex } = data.payload || {};
          console.log(`📨 [Socket.IO] photo-captured 상세:`, {
            imageUrl,
            cutId,
            cutIndex,
            myUserId: this.userId,
            note: '방장이 아닌 참가자: WebSocket으로 직접 imageUrl 수신 (GET API 호출 안함)',
          });
          if (imageUrl) {
            console.log(`📨 [Socket.IO] setLatestCutUrl 호출:`, imageUrl);
            usePhotoBoothStore.getState().setLatestCutUrl(imageUrl);
          } else {
            console.warn(`⚠️ [Socket.IO] photo-captured: imageUrl 없음`);
          }
        });

        // avatar-selected 이벤트 (채팅용 아바타 ID 공유)
        this._socket.on("avatar-selected", (data) => {
          const avatarId = data?.payload?.avatarId;
          if (avatarId) {
            console.log(`📨 [Socket.IO] avatar-selected:`, avatarId);
            useSessionStore.getState().setSelectedAvatar(avatarId);
          }
        });

        // ============================================
        // 연결 이벤트: join emit + ack resolve만 수행
        // ============================================
        this._socket.on("connect", () => {
          console.log(
            `✅ [Socket.IO] 연결 성공 (Socket ID: ${this._socket?.id}, userId: ${this.userId})`,
          );
          this.connected = true;

          // 중복 join 방지: 이미 join했으면 스킵
          if (this.hasJoined) {
            console.log("⚠️ [Socket.IO] 이미 join됨, 중복 join 스킵");
            return;
          }

          const joinData: JoinRoomRequest = {
            roomCode: this.roomCode,
            userId: this.userId,
            nickname: this.nickname,
          };
          console.log(`📤 [Socket.IO] join 전송:`, joinData);
          this._socket?.emit("join", joinData, (ack: JoinAckResponse) => {
            console.log("📥 [Socket.IO] join ack:", ack);
            this.hasJoined = true; // join 완료 표시
            resolve(ack);
          });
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
    if (this._socket) {
      this._socket.disconnect();
      this._socket = null;
    }
    this.connected = false;
    this.hasJoined = false; // join 상태 초기화
    this.messageCallbacks = [];
    this.joinCallbacks = [];
    this.leaveCallbacks = [];
    this.moveCallbacks = [];
    this.readyCallbacks = [];
    this.zIndexCallbacks = [];
    this.userDisconnectedCallbacks = [];
    this.userReconnectedCallbacks = [];
    this.userKickedCallbacks = [];
    // ✅ Cut 콜백도 초기화
    this.cutProcessingCallbacks = [];
    this.cutEnhancedCallbacks = [];
    // ✅ AI 레이어 콜백 초기화
    this.aiLayerUpdateCallbacks = [];
    // ✅ 카운트다운 콜백 초기화
    this.countdownStartCallbacks = [];
    // ✅ 크기 조절 콜백 초기화
    this.resizeCallbacks = [];
  }

  // 범용 이벤트 메서드 (no-op, 프로토콜 미지원)
  sendToAll(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    // Not implemented for this protocol
  }
  sendToOthers(
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    // Not implemented for this protocol
  }
  sendToUser(
    targetId: string,
    eventType: string,
    payload: unknown,
    roomCode: string,
    senderId: string,
  ): void {
    // Not implemented for this protocol
  }

  /**
   * 방장만 kick emit 가능, ack로 성공/실패 처리
   */
  sendKick(
    targetUserId: string,
    callback?: (ack: {
      success: boolean;
      reason?: string;
      message?: string;
    }) => void,
  ): void {
    if (!this._socket) return;
    this._socket.emit(
      "kick",
      { roomCode: this.roomCode, targetUserId },
      (ack: { success: boolean; reason?: string; message?: string }) => {
        if (callback) callback(ack);
      },
    );
  }

  // ✅ AI 레이어 전송
  sendAILayer(x: number, y: number, width: number, height: number): void {
    if (!this._socket) return;
    const data: AILayerRequest = {
      roomCode: this.roomCode,
      userId: this.userId,
      x,
      y,
      width,
      height,
    };
    console.log(`📤 [Socket.IO] ai-layer 전송:`, data);
    this._socket.emit("ai-layer", data);
  }

  // ✅ 카운트다운 시작 전송
  sendCountdownStart(): void {
    if (!this._socket) return;
    const data: CountdownStartRequest = {
      roomCode: this.roomCode,
      userId: this.userId,
    };
    console.log(`📤 [Socket.IO] countdown-start 전송:`, data);
    this._socket.emit("countdown-start", data);
  }

  onUserDisconnected(callback: (data: UserDisconnectedEvent) => void): void {
    this.userDisconnectedCallbacks.push(callback);
  }

  onUserReconnected(callback: (data: UserReconnectedEvent) => void): void {
    this.userReconnectedCallbacks.push(callback);
  }

  onUserKicked(callback: (data: UserKickedEvent) => void): void {
    this.userKickedCallbacks.push(callback);
  }

  // ✅ Cut 이벤트 콜백 등록
  onCutProcessing(callback: (data: CutProcessingEvent) => void): void {
    this.cutProcessingCallbacks.push(callback);
  }

  onCutEnhanced(callback: (data: CutEnhancedEvent) => void): void {
    this.cutEnhancedCallbacks.push(callback);
  }

  // ✅ AI 레이어 콜백 등록
  onAILayerUpdate(callback: (data: AILayerUpdated) => void): void {
    this.aiLayerUpdateCallbacks.push(callback);
  }

  // ✅ 카운트다운 콜백 등록
  onCountdownStart(callback: (data: CountdownStarted) => void): void {
    this.countdownStartCallbacks.push(callback);
  }

  // ✅ 크기 조절 콜백 등록
  onResize(callback: (data: ResizeUpdated) => void): void {
    this.resizeCallbacks.push(callback);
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
