// src/stores/useWebRTCStore.ts 
import { create } from "zustand";
import type { ISignalingService } from "@/services/signaling";
import { SignalingFactory } from "@/services/signaling";
import { PeerConnection } from "@/utils/webrtc/PeerConnection";
import type { LayerInfo } from "@/services/signaling/types";
import { useRoomStore } from "./useRoomStore";
import { useAuthStore } from "./useAuthStore";
import { usePhotoBoothStore, DEFAULT_COMPOSITION_CONFIG } from "./photoBoothStore";
import { useSessionStore } from "./useSessionStore";
import type { AILayerUpdated } from "@/services/signaling/types";

interface PeerState {
  id: string;
  nickname: string;
  stream?: MediaStream;
  position: { x: number; y: number };
  ready: boolean;
  connection?: PeerConnection;
  // 크기 동기화용
  width?: number;
  height?: number;
}

// Pending signal을 위한 인터페이스

interface PendingOffer {
  senderId: string;
  offer: RTCSessionDescriptionInit;
}

interface PendingIceCandidate {
  senderId: string;
  candidate: RTCIceCandidateInit;
}

// ✅ AI 레이어 상태
interface AILayerState {
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex?: number;
}

interface WebRTCState {
  // 기본 정보
  myUserId: string;
  myNickname: string;
  roomCode: string;

  // 스트림 및 Peer 상태
  myStream: MediaStream | null;
  peers: Record<string, PeerState>;

  // 연결 상태
  isConnected: boolean;
  isJoining: boolean; // ✅ 방안 4: 연결 진행 중 플래그 (mutex)
  signalingService: ISignalingService | null;

  // 미디어 상태 (내 것만)
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;

  // 레이어 정보
  layers: LayerInfo[];

  // ✅ AI 레이어 상태
  aiLayer: AILayerState;

  // Pending signals (myStream이 없을 때 받은 시그널 버퍼링)
  pendingOffers: PendingOffer[];
  pendingIceCandidates: PendingIceCandidate[];

  // Actions
  setMyStream: (stream: MediaStream) => void;
  setUserInfo: (userId: string, nickname: string) => void;

  // WebRTC 방 관리
  joinRoom: (
    roomCode: string,
    userId: string,
    nickname: string,
  ) => Promise<void>;
  leaveRoom: () => void;

  // Peer 관리
  addPeer: (id: string, nickname: string) => void;
  removePeer: (id: string) => void;
  updatePeerStream: (id: string, stream: MediaStream) => void;
  updatePeerPosition: (id: string, x: number, y: number) => void;
  updatePeerReady: (id: string, ready: boolean) => void;

  // WebRTC 시그널링
  createPeerConnection: (peerId: string) => Promise<void>;
  handleOffer: (
    senderId: string,
    offer: RTCSessionDescriptionInit,
  ) => Promise<void>;
  handleAnswer: (
    senderId: string,
    answer: RTCSessionDescriptionInit,
  ) => Promise<void>;
  handleIceCandidate: (
    senderId: string,
    candidate: RTCIceCandidateInit,
  ) => Promise<void>;

  // 미디어 제어
  toggleAudio: () => void;
  toggleVideo: () => void;

  // 위치/준비/레이어 관리
  sendMove: (x: number, y: number) => void;
  sendReady: (ready: boolean) => void;
  updateLayers: (layers: LayerInfo[]) => void;

  // 범용 이벤트
  sendToAll: (eventType: string, payload: unknown) => void;
  sendToOthers: (eventType: string, payload: unknown) => void;
  sendToUser: (targetId: string, eventType: string, payload: unknown) => void;
  
  // 크기 동기화
  sendResize: (width: number, height: number) => void;
  updatePeerSize: (id: string, width: number, height: number) => void;

  // ✅ AI 레이어 동기화
  sendAILayer: (id: string, x: number, y: number, width: number, height: number) => void;
  updateAILayer: (x: number, y: number, width: number, height: number) => void;

  // ✅ 카운트다운 동기화
  sendCountdownStart: () => void;
}

export const useWebRTCStore = create<WebRTCState>((set, get) => ({
  // 초기 상태
  myUserId: "",
  myNickname: "",
  roomCode: "",
  myStream: null,
  peers: {},
  isConnected: false,
  isJoining: false, // ✅ 방안 4: 초기값
  signalingService: null,
  isAudioEnabled: true,
  isVideoEnabled: true,
  layers: [],
  aiLayer: {
    x: DEFAULT_COMPOSITION_CONFIG.companionX,
    y: DEFAULT_COMPOSITION_CONFIG.companionY,
    width: DEFAULT_COMPOSITION_CONFIG.companionWidth,
    height: DEFAULT_COMPOSITION_CONFIG.companionHeight,
    zIndex: 100,
  },
  pendingOffers: [],
  pendingIceCandidates: [],

  setMyStream: (stream) => {
    console.log('[WebRTCStore][setMyStream] called', stream);

    const { peers, myStream: previousStream } = get();

    // ✅ 기존 Peer Connection들의 비디오 트랙 교체 (배경 제거 스트림 전환용)
    if (previousStream && stream !== previousStream) {
      const newVideoTrack = stream.getVideoTracks()[0];
      if (newVideoTrack) {
        console.log('[WebRTCStore][setMyStream] 🔄 Replacing video tracks for all peers...');
        Object.entries(peers).forEach(([peerId, peer]) => {
          if (peer.connection) {
            peer.connection.replaceVideoTrack(newVideoTrack)
              .then((success) => {
                if (success) {
                  console.log(`[WebRTCStore][setMyStream] ✅ Track replaced for peer: ${peerId}`);
                }
              });
          }
        });
      }
    }

    // ✅ 비디오 트랙이 있으면 isVideoEnabled을 true로 복원
    if (stream.getVideoTracks().length > 0) {
      set({ myStream: stream, isVideoEnabled: true });
    } else {
      set({ myStream: stream });
    }

    // RoomStore에도 반영 (connected: true로 명시)
    const myUserId = get().myUserId;
    if (myUserId) {
      console.log('[WebRTCStore][setMyStream] setParticipantStream & updateParticipant', myUserId);
      useRoomStore.getState().setParticipantStream(myUserId, stream);
      useRoomStore.getState().updateParticipant(myUserId, { connected: true, videoEnabled: stream.getVideoTracks().length > 0 });
    }

    // ✅ Pending offers 처리 (myStream이 없어서 대기 중이던 offer들)
    const { pendingOffers, pendingIceCandidates } = get();
    if (pendingOffers.length > 0) {
      console.log(`🔄 [setMyStream] ${pendingOffers.length}개의 pending offer 처리 시작`);
      const offersToProcess = [...pendingOffers];
      set({ pendingOffers: [] }); // 먼저 비우기

      offersToProcess.forEach(({ senderId, offer }) => {
        console.log(`🔄 [setMyStream] pending offer 처리: ${senderId}`);
        get().handleOffer(senderId, offer);
      });
    }

    // ✅ Pending ice candidates 처리
    if (pendingIceCandidates.length > 0) {
      console.log(`🔄 [setMyStream] ${pendingIceCandidates.length}개의 pending ice-candidate 처리 시작`);
      const candidatesToProcess = [...pendingIceCandidates];
      set({ pendingIceCandidates: [] }); // 먼저 비우기

      candidatesToProcess.forEach(({ senderId, candidate }) => {
        get().handleIceCandidate(senderId, candidate);
      });
    }

    // ✅ 스트림 없이 입장 후 나중에 스트림이 생긴 경우, 기존 peers 중 connection 없는 peer에 대해 PeerConnection 생성
    if (!previousStream && stream) {
      const currentPeers = get().peers;
      Object.entries(currentPeers).forEach(([peerId, peer]) => {
        if (!peer.connection) {
          console.log(`[setMyStream] 스트림 없이 입장 후 스트림 획득 → peer connection 생성: ${peerId}`);
          get().createPeerConnection(peerId);
        }
      });
    }
  },

  setUserInfo: (userId, nickname) =>
    set({ myUserId: userId, myNickname: nickname }),

  /**
   * 방 입장(에러 처리 추가)
   */
  joinRoom: async (roomCode: string, userId: string, nickname: string) => {
    //로그인 체크
    const { isAuthenticated, user } = useAuthStore.getState();
    if (!isAuthenticated || !user) {
      throw new Error("로그인이 필요합니다.");
    }

    const actualUserId = userId || user.id;
    const actualNickname = nickname || user.nickname;

    // ✅ 방안 4: 이미 연결 진행 중이면 대기 후 재시도
    const { isJoining, isConnected, roomCode: currentRoomCode, signalingService } = get();
    if (isJoining) {
      console.log('[WebRTCStore] 연결 진행 중... 대기');
      // 최대 5초 대기 (100ms 간격으로 체크)
      for (let i = 0; i < 50; i++) {
        await new Promise(resolve => setTimeout(resolve, 100));
        if (!get().isJoining) {
          console.log('[WebRTCStore] 연결 완료 대기 끝');
          break;
        }
      }
      // 대기 후에도 진행 중이면 에러
      if (get().isJoining) {
        console.error('[WebRTCStore] 연결 타임아웃');
        throw new Error('연결 타임아웃');
      }
    }

    // ✅ 방안 3: 같은 방에 이미 연결되어 있으면 절대로 leaveRoom 호출 안 함
    if (isConnected && currentRoomCode === roomCode && signalingService?.isConnected()) {
      console.log('[WebRTCStore] 이미 연결되어 있음 - skip:', roomCode);
      return;
    }

    // ✅ 방안 4: 연결 진행 중 플래그 설정
    set({ isJoining: true });

    try {
      // ✅ 방안 3: 다른 방이거나 연결이 끊긴 상태일 때만 정리
      if (currentRoomCode !== roomCode && (isConnected || signalingService)) {
        console.log('[WebRTCStore] 다른 방으로 이동 - 기존 연결 정리 중...', { currentRoomCode, targetRoomCode: roomCode });
        get().leaveRoom();
        // disconnect 완료 대기 (타이밍 race condition 방지)
        await new Promise(resolve => setTimeout(resolve, 150));
      } else if (!isConnected && signalingService && !signalingService.isConnected()) {
        // 같은 방이지만 연결이 끊긴 경우에만 정리
        console.log('[WebRTCStore] 같은 방이지만 연결 끊김 - 재연결 시도');
        get().leaveRoom();
        await new Promise(resolve => setTimeout(resolve, 150));
      }

      const service = SignalingFactory.create();

    // ============================================
    // 시그널링 이벤트 리스너 등록
    // ============================================

    // Cut 처리 시작 이벤트
    service.onCutProcessing((data) => {
      console.log(`🔄 [cut-processing]`, data);
      // photoBoothStore에 로딩 상태 설정
      usePhotoBoothStore.getState().setCutProcessing(true);
    });

    // Cut 처리 완료 이벤트
    service.onCutEnhanced((data) => {
      console.log(`✅ [cut-enhanced]`, data);
      // photoBoothStore에 로딩 상태 해제
      usePhotoBoothStore.getState().setCutProcessing(false);
      
      if (data.status === "completed" && data.imageUrl) {
        // 처리 완료 시 이미지 URL 업데이트
        usePhotoBoothStore.getState().setEnhancedImageUrl(data.imageUrl);
      } else if (data.status === "failed") {
        // 실패 시 에러 처리
        console.error("[cut-enhanced] 화질 향상 실패:", data.message);
      }
    });

    // user-disconnected 이벤트 처리 (신규 타입)
    service.onUserDisconnected((data) => {
      console.log(
        `❌ [user-disconnected] ${data.nickname} (${data.userId})`,
        data,
      );
      // Peer 제거
      get().removePeer(data.userId);
      // Room Store에서도 제거
      useRoomStore.getState().removeParticipant(data.userId);
    });

    // user-reconnected 이벤트 처리 (신규)
    service.onUserReconnected((data) => {
      console.log(
        `🔄 [user-reconnected] ${data.nickname} (${data.userId})`,
        data,
      );
      // 기존 PeerConnection 정리 후 Offer 재생성
      get().removePeer(data.userId);
      get().addPeer(data.userId, data.nickname);
      // Room Store에도 추가 (중복 방지)
      const roomStore = useRoomStore.getState();
      if (!roomStore.roomInfo?.participants.some(p => p.id === data.userId)) {
        roomStore.addParticipant({
          id: data.userId,
          nickname: data.nickname,
          isHost: false,
          ready: false,
          connected: true,
          audioEnabled: true,
          videoEnabled: true,
        });
      }
      // Offer 재생성
      get().createPeerConnection(data.userId);
    });

    // user-kicked 이벤트 처리 (신규)
    service.onUserKicked((data) => {
      console.log(
        `⛔ [user-kicked] ${data.nickname} (${data.userId}) by ${data.by}`,
        data,
      );
      const { myUserId } = get();
      if (data.userId === myUserId) {
        // 내가 강퇴당함: 홈으로 이동
        alert("방장에 의해 강퇴되었습니다. 홈으로 이동합니다.");
        window.location.href = "/";
      } else {
        // 다른 유저 강퇴: Peer/참가자 제거
        get().removePeer(data.userId);
        useRoomStore.getState().removeParticipant(data.userId);
      }
    });

    // ✅ AI 레이어 업데이트 수신
    service.onAILayerUpdate((data: AILayerUpdated) => {
      // payload 객체에서 값 구조분해 후 전달
      const { x, y, width, height } = data.payload || {};
      console.log(`🎨 [ai-layer-updated] from ${data.senderId}`, data);
      if (data.senderId !== actualUserId) {
        get().updateAILayer(x, y, width, height);
      }
    });

    // ✅ 카운트다운 수신은 WebSocketSignalingService 생성자에서 직접 처리
    // (photo-captured와 동일 패턴: 서버가 send-all의 eventType을 소켓 이벤트명으로 재방출)

    // ✅ 크기 조절 수신
    service.onResize((data) => {
      console.log(`📐 [resize-updated] ${data.userId}`, data);
      if (data.userId !== actualUserId) {
        get().updatePeerSize(data.userId, data.width, data.height);
      }
    });

    /**
     * user-joined: 새 유저 입장
     */
    service.onPeerJoin(async (peerId, peerNickname) => {
      console.log(`✅ [user-joined] ${peerNickname} (${peerId})`);

      // WebRTC Store에 Peer 추가
      get().addPeer(peerId, peerNickname);

      // RoomInfo를 강제로 fetch/set 하여 항상 최신 상태로 동기화
      try {
        const info = await import("@/api/roomService").then(m => m.getRoomInfo(get().roomCode));
        if (info) {
          useRoomStore.getState().setRoomInfo(info);
          console.log("[WebRTCStore] onPeerJoin RoomInfo 강제 fetch 및 set", info);
        }
      } catch (e) {
        console.error("[WebRTCStore] onPeerJoin RoomInfo fetch 실패", e);
      }

      // Room Store에도 추가 (중복 방지)
      const roomStore = useRoomStore.getState();
      if (!roomStore.roomInfo?.participants.some(p => p.id === peerId)) {
        roomStore.addParticipant({
          id: peerId,
          nickname: peerNickname,
          isHost: false,
          ready: false,
          connected: true,
          audioEnabled: true,
          videoEnabled: true,
        });
      }

      // 채팅용 아바타 ID 전파 (새로 들어온 참가자에게)
      const selectedAvatarId = useSessionStore.getState().selectedAvatarId;
      if (selectedAvatarId && service.socket) {
        service.socket.emit("send-to", {
          roomCode,
          senderId: actualUserId,
          targetId: peerId,
          eventType: "avatar-selected",
          payload: { avatarId: selectedAvatarId },
        });
      }

      // 새로운 Peer에게 Offer 전송
      get().createPeerConnection(peerId);
    });

    /**
     * user-left: 유저 퇴장
     */
    service.onPeerLeave((peerId) => {
      console.log(`❌ [user-left] ${peerId}`);

      // WebRTC Store에서 Peer 제거
      get().removePeer(peerId);

      // Room Store에서도 제거
      useRoomStore.getState().removeParticipant(peerId);
    });

    /**
     * WebRTC 시그널링 (offer, answer, ice-candidate)
     */
    service.onMessage((message) => {
      const { type, senderId, payload } = message;

      if (type === "offer") {
        get().handleOffer(senderId, payload as RTCSessionDescriptionInit);
      } else if (type === "answer") {
        get().handleAnswer(senderId, payload as RTCSessionDescriptionInit);
      } else if (type === "ice-candidate") {
        get().handleIceCandidate(senderId, payload as RTCIceCandidateInit);
      }
    });

    /**
     * move-updated: 위치 이동
     */
    service.onMove((data) => {
      if (data.userId !== userId) {
        get().updatePeerPosition(data.userId, data.x, data.y);
        useRoomStore
          .getState()
          .setParticipantPosition(data.userId, data.x, data.y);
      }
    });

    /**
     * ready-updated: 준비 상태 변경
     */
    service.onReady((data) => {
      console.log(`✅ [ready-updated] ${data.userId}: ${data.ready}`);

      if (data.userId !== userId) {
        get().updatePeerReady(data.userId, data.ready);
        useRoomStore.getState().setParticipantReady(data.userId, data.ready);
      }
    });

    /**
     * z-index-updated: 레이어 순서 변경
     */
    service.onZIndex((data) => {
      console.log(`📊 [z-index-updated] from ${data.userId}`, data.layers);
      set({ layers: data.layers });

      // ✅ PhotoBoothStore의 layers도 업데이트 (CompositionCanvas에서 사용)
      // ✅ 기존 layers의 position/size 정보를 보존하면서 zIndex만 업데이트
      const photoBoothStore = usePhotoBoothStore.getState();
      const existingLayers = photoBoothStore.layers;
      const total = data.layers.length;

      const photoBoothLayers: Array<{
        id: string;
        name: string;
        type: 'user' | 'background';
        zIndex: number;
        x?: number;
        y?: number;
        width?: number;
        height?: number;
      }> = data.layers.map((layerInfo, idx) => {
        // 기존 레이어 찾기
        const existingLayer = existingLayers.find((l) => l.id === layerInfo.userId);

        return {
          id: layerInfo.userId,
          name: layerInfo.nickname || '참가자',
          type: (layerInfo.type === 'bg' ? 'background' : layerInfo.type === 'ai' ? 'background' : 'user') as 'user' | 'background',
          zIndex: total - idx,
          // ✅ 기존 position/size 정보 보존
          ...(existingLayer && {
            x: existingLayer.x,
            y: existingLayer.y,
            width: existingLayer.width,
            height: existingLayer.height,
          }),
        };
      });

      console.log('[WebRTCStore] z-index 업데이트 (position/size 보존):', photoBoothLayers);
      usePhotoBoothStore.getState().setLayers(photoBoothLayers);
    });

    // ============================================
    // 시그널링 서버 연결 (ACK 처리, 신규 프로토콜)
    // ============================================
    const ack = await service.connect(roomCode, actualUserId, actualNickname);
    if (!ack.success) {
      // RoomStore에 에러 설정
      useRoomStore
        .getState()
        .setError(ack.message || ack.reason || "방 입장 실패");
      switch (ack.reason) {
        case "room-full":
          alert("방 인원이 가득 찼습니다. (3/3명)");
          window.location.href = "/";
          break;
        case "already-joined":
          alert("이미 참여 중인 방입니다.");
          window.location.href = "/";
          break;
        case "invalid-room":
          alert("존재하지 않는 방입니다.");
          window.location.href = "/";
          break;
        case "not-waiting":
          alert("현재 입장할 수 없는 방 상태입니다.");
          window.location.href = "/";
          break;
        case "unauthorized":
          alert("인증이 필요합니다.");
          window.location.href = "/";
          break;
        default:
          alert("방 입장에 실패했습니다.");
      }
      throw new Error(ack.message || ack.reason || "방 입장 실패");
    }

      set({
        roomCode,
        myUserId: actualUserId,
        myNickname: actualNickname,
        signalingService: service,
        isConnected: true,
      });

      // joinRoom ACK 성공 후, currentStage 복원
      if (ack.currentStage) {
        useSessionStore.getState().setStage(ack.currentStage as import("./useSessionStore").SessionStage);
      }

      // Room Store에 내 정보 설정
      const roomStore = useRoomStore.getState();
      roomStore.setMyNickname(actualNickname);

      // 방 생성자면 강제로 roomInfo 업데이트
      if (roomStore.roomInfo && !roomStore.roomInfo.hostId) {
        console.warn("[패치] hostId가 없어서 자동 설정");
        roomStore.setRoomInfo({
          ...roomStore.roomInfo,
          hostId: actualUserId,
        });
      }
    } catch (error) {
      console.error('[WebRTCStore] joinRoom 에러:', error);
      throw error;
    } finally {
      // ✅ 방안 4: 연결 완료 후 플래그 해제
      set({ isJoining: false });
    }
  },

  /**
   * 방 퇴장
   */
  leaveRoom: () => {
    const { peers, myStream } = get();

    // 모든 Peer Connection 종료
    Object.values(peers).forEach((peer) => {
      peer.connection?.close();
    });

    // ✅ 내 스트림 트랙 정리 (cleanup에서 제거했으므로 여기서 처리)
    if (myStream) {
      myStream.getTracks().forEach((track) => track.stop());
    }

    // 시그널링 서비스 초기화 (Factory 싱글톤 리셋)
    SignalingFactory.reset();

    set({
      myStream: null,
      peers: {},
      isConnected: false,
      signalingService: null,
      roomCode: "",
      pendingOffers: [],
      pendingIceCandidates: [],
    });

    // Room Store 초기화
    useRoomStore.getState().reset();
  },

  /**
   * Peer 추가
   */
  addPeer: (id, nickname) => {
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: {
          id,
          nickname,
          position: { x: DEFAULT_COMPOSITION_CONFIG.userX, y: DEFAULT_COMPOSITION_CONFIG.userY },
          ready: false,
        },
      },
    }));
  },

  /**
   * Peer 제거
   */
  removePeer: (id) => {
    set((state) => {
      const peer = state.peers[id];
      peer?.connection?.close();

      const newPeers = { ...state.peers };
      delete newPeers[id];
      return { peers: newPeers };
    });
  },

  /**
   * Peer 스트림 업데이트
   */
  updatePeerStream: (id, stream) => {
    console.log('[WebRTCStore][updatePeerStream] called', id, stream);
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], stream },
      },
    }));

    // Room Store에도 반영 (connected: true로 명시)
    console.log('[WebRTCStore][updatePeerStream] setParticipantStream & updateParticipant', id);
    useRoomStore.getState().setParticipantStream(id, stream);
    useRoomStore.getState().updateParticipant(id, { connected: true });
  },

  // 크기 동기화: 내 크기 변경 시 서버로 전송
  sendResize: (width, height) => {
    const { signalingService, roomCode, myUserId } = get();
    if (signalingService && roomCode && myUserId) {
      const data = { roomCode, userId: myUserId, width, height };
      if (signalingService.socket) {
        signalingService.socket.emit("resize", data);
      }

      // ✅ 자신의 peers도 즉시 업데이트 (Optimistic Update)
      get().updatePeerSize(myUserId, width, height);
    }
  },

  // 크기 동기화: peer의 크기 변경 수신 시 상태 업데이트
  updatePeerSize: (id, width, height) => {
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: {
          ...state.peers[id],
          width,
          height,
        },
      },
    }));
  },

  /**
   * Peer 위치 업데이트
   */
  updatePeerPosition: (id, x, y) => {
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], position: { x, y } },
      },
    }));
  },

  /**
   * Peer 준비 상태 업데이트
   */
  updatePeerReady: (id, ready) => {
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], ready },
      },
    }));
  },

  /**
   * Peer Connection 생성 및 Offer 전송
   */
  createPeerConnection: async (peerId: string) => {
    const { myStream, signalingService } = get();

    if (!signalingService) {
      console.error("❌ Signaling Service가 없습니다.");
      return;
    }

    if (!myStream) {
      console.warn(`⏳ [createPeerConnection] myStream 없음 - 스트림 획득 후 자동 생성됨 (peer: ${peerId})`);
      return;
    }

    const pc = new PeerConnection();

    // Local Stream 추가
    myStream.getTracks().forEach((track) => {
      pc.addTrack(track, myStream);
    });

    // Remote Stream 수신 처리
    pc.onTrack((stream) => {
      console.log(`📹 Peer ${peerId} 스트림 수신`);
      get().updatePeerStream(peerId, stream);
    });

    // ICE Candidate 처리
    pc.onIceCandidate((candidate) => {
      signalingService.sendIceCandidate(peerId, candidate);
    });

    // 연결 상태 모니터링
    pc.onConnectionStateChange((state) => {
      console.log(`🔗 Peer ${peerId} 연결 상태: ${state}`);

      if (state === "failed") {
        get().removePeer(peerId);
      } else if (state === "disconnected") {
        setTimeout(() => {
          const peer = get().peers[peerId];
          if (
            peer?.connection?.connectionState === "disconnected" ||
            peer?.connection?.connectionState === "failed"
          ) {
            get().removePeer(peerId);
          }
        }, 5000);
      }
    });

    // Peer에 Connection 저장
    set((state) => ({
      peers: {
        ...state.peers,
        [peerId]: { ...state.peers[peerId], connection: pc },
      },
    }));

    // Offer 생성 및 전송
    const offer = await pc.createOffer();
    signalingService.sendOffer(peerId, offer);
  },

  /**
   * Offer 수신 처리
   */
  handleOffer: async (senderId: string, offer: RTCSessionDescriptionInit) => {
    console.log(`📥 [handleOffer] from ${senderId}`);
    const { myStream, signalingService, peers, pendingOffers } = get();

    // myStream이 없으면 pending queue에 추가
    if (!myStream) {
      console.warn(`⏳ [handleOffer] myStream 없음 - pending queue에 추가: ${senderId}`);
      set({ pendingOffers: [...pendingOffers, { senderId, offer }] });
      return;
    }

    if (!signalingService) {
      console.warn(`⚠️ [handleOffer] signalingService 없음 - 스킵`);
      return;
    }

    let pc = peers[senderId]?.connection;

    // Connection이 없으면 새로 생성
    if (!pc) {
      pc = new PeerConnection();

      myStream.getTracks().forEach((track) => {
        pc!.addTrack(track, myStream);
      });

      pc.onTrack((stream) => {
        get().updatePeerStream(senderId, stream);
      });

      pc.onIceCandidate((candidate) => {
        signalingService.sendIceCandidate(senderId, candidate);
      });

      pc.onConnectionStateChange((state) => {
        console.log(`🔗 Peer ${senderId} 연결 상태: ${state}`);

        if (state === "failed") {
          get().removePeer(senderId);
        } else if (state === "disconnected") {
          setTimeout(() => {
            const peer = get().peers[senderId];
            if (
              peer?.connection?.connectionState === "disconnected" ||
              peer?.connection?.connectionState === "failed"
            ) {
              get().removePeer(senderId);
            }
          }, 5000);
        }
      });

      set((state) => ({
        peers: {
          ...state.peers,
          [senderId]: { ...state.peers[senderId], connection: pc },
        },
      }));
    }

    // Offer 설정 및 Answer 생성
    console.log(`✅ [handleOffer] setRemoteDescription 실행`);
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    console.log(`📤 [handleOffer] Answer 전송 to ${senderId}`);
    signalingService.sendAnswer(senderId, answer);
  },

  /**
   * Answer 수신 처리
   */
  handleAnswer: async (senderId: string, answer: RTCSessionDescriptionInit) => {
    console.log(`📥 [handleAnswer] from ${senderId}`);
    const peer = get().peers[senderId];

    if (peer?.connection) {
      console.log(`✅ [handleAnswer] setRemoteDescription 실행`);
      await peer.connection.setRemoteDescription(answer);
    } else {
      console.warn(`⚠️ [handleAnswer] peer connection 없음: ${senderId}`);
    }
  },

  /**
   * ICE Candidate 수신 처리
   */
  handleIceCandidate: async (
    senderId: string,
    candidate: RTCIceCandidateInit,
  ) => {
    const { peers, myStream, pendingIceCandidates } = get();
    const peer = peers[senderId];

    // peer connection이 없으면 (offer가 pending 중이면) queue에 추가
    if (!peer?.connection) {
      // myStream도 없으면 pending queue에 추가
      if (!myStream) {
        console.log(`⏳ [handleIceCandidate] peer connection 없음 - pending queue에 추가: ${senderId}`);
        set({ pendingIceCandidates: [...pendingIceCandidates, { senderId, candidate }] });
      } else {
        console.warn(`⚠️ [handleIceCandidate] peer connection 없음 (stream은 있음): ${senderId}`);
      }
      return;
    }

    await peer.connection.addIceCandidate(candidate);
  },

  /**
   * 오디오 토글
   */
  toggleAudio: () => {
    const { myStream, isAudioEnabled, myUserId } = get();

    if (myStream) {
      myStream.getAudioTracks().forEach((track) => {
        track.enabled = !isAudioEnabled;
      });
      set({ isAudioEnabled: !isAudioEnabled });

      // Room Store에도 반영
      useRoomStore.getState().toggleParticipantAudio(myUserId);
    }
  },

  /**
   * 비디오 토글
   */
  toggleVideo: () => {
    const { myStream, isVideoEnabled, myUserId } = get();

    if (myStream) {
      myStream.getVideoTracks().forEach((track) => {
        track.enabled = !isVideoEnabled;
      });
      set({ isVideoEnabled: !isVideoEnabled });

      // Room Store에도 반영
      useRoomStore.getState().toggleParticipantVideo(myUserId);
    }
  },

  /**
   * 위치 이동 전송
   */
  sendMove: (x, y) => {
    const { signalingService, myUserId } = get();
    signalingService?.sendMove(x, y);

    // ✅ 자신의 peers도 즉시 업데이트 (Optimistic Update)
    get().updatePeerPosition(myUserId, x, y);
  },

  /**
   * 준비 상태 전송
   */
  sendReady: (ready) => {
    const { signalingService, myUserId } = get();
    signalingService?.sendReady(ready);

    // Room Store에도 즉시 반영 (Optimistic Update)
    useRoomStore.getState().setParticipantReady(myUserId, ready);
  },

  /**
   * 레이어 순서 업데이트
   */
  updateLayers: (layers) => {
    const { signalingService } = get();
    signalingService?.sendZIndex(layers);
    set({ layers });
  },

  /**
   * ✅ AI 레이어 이동/리사이즈 전송 (방장만)
   */
  sendAILayer: (id: string, x: number, y: number, width: number, height: number, zIndex?: number) => {
    const { sendToOthers } = get();
    // 방장만 호출하도록 UI에서 제어됨
    // ai-layer-updated 이벤트로 참가자 동기화
    sendToOthers("ai-layer-updated", { userId: id, x, y, width, height, zIndex });
    // Optimistic update (방장 본인도 즉시 적용)
    set({ aiLayer: { x, y, width, height, zIndex } });
  },

  /**
   * ✅ AI 레이어 상태 업데이트 (수신)
   */
  updateAILayer: (x: number, y: number, width: number, height: number, zIndex?: number) => {
    console.log('[WebRTCStore][updateAILayer] AI 레이어 값 수신:', { x, y, width, height, zIndex });
    set({ aiLayer: { x, y, width, height, zIndex } });
  },

  /**
   * ✅ 카운트다운 값 브로드캐스트 (방장만)
   */
  sendCountdownStart: () => {
    const { sendToAll } = get();
    let count = 3;
    console.log('[WebRTCStore] 카운트다운 브로드캐스트 시작');

    const interval = setInterval(() => {
      console.log(`[WebRTCStore] 카운트다운 브로드캐스트: ${count}`);

      // ✅ 매 실행마다 최신 store 상태를 가져옴 (클로저 문제 해결)
      const photoBoothStore = usePhotoBoothStore.getState();

      // ✅ 1. 다른 참가자들에게 브로드캐스트
      sendToAll("countdown", { count });

      // ✅ 2. 방장 자신의 store도 업데이트 (UI에 3, 2, 1 표시)
      photoBoothStore.setCountdownValue(count);

      // ✅ 3. count === 1일 때 interval 종료 후, 1초 뒤 촬영 (포즈 영상 재생 시간 확보)
      if (count === 1) {
        clearInterval(interval);
        console.log('[WebRTCStore] 카운트다운 "1" 표시, 1초 후 촬영 예정');
        setTimeout(() => {
          const latestStore = usePhotoBoothStore.getState();
          console.log('[WebRTCStore] 카운트다운 완료, 방장 onComplete 호출');
          if (latestStore.countdown.onComplete) {
            latestStore.countdown.onComplete();
            console.log('[WebRTCStore] 방장 onComplete 호출 완료');
          } else {
            console.warn('[WebRTCStore] 방장 onComplete 콜백 없음');
          }
        }, 1000);
        return;
      }

      count--;
      if (count === 0) {
        console.log('[WebRTCStore] 카운트다운 브로드캐스트 종료');
        clearInterval(interval);
      }
    }, 1000);
  },

  /**
   * 범용 이벤트 - 모든 참가자에게 전송 (본인 포함)
   */
  sendToAll: (eventType: string, payload: unknown) => {
    const { signalingService, roomCode, myUserId } = get();

    if (!signalingService) {
      console.error("❌ Signaling service not connected");
      return;
    }

    signalingService.socket?.emit("send-all", {
      roomCode,
      senderId: myUserId,
      eventType,
      payload,
    });
  },

  /**
   * 범용 이벤트 - 다른 참가자에게만 전송 (본인 제외)
   */
  sendToOthers: (eventType: string, payload: unknown) => {
    const { signalingService, roomCode, myUserId } = get();

    if (!signalingService) {
      console.error("❌ Signaling service not connected");
      return;
    }

    signalingService.socket?.emit("send-others", {
      roomCode,
      senderId: myUserId,
      eventType,
      payload,
    });
  },

  /**
   * 범용 이벤트 - 특정 유저에게만 전송 (1:1)
   */
  sendToUser: (targetId: string, eventType: string, payload: unknown) => {
    const { signalingService, roomCode, myUserId } = get();

    if (!signalingService) {
      console.error("❌ Signaling service not connected");
      return;
    }

    signalingService.socket?.emit("send-to", {
      roomCode,
      senderId: myUserId,
      targetId,
      eventType,
      payload,
    });
  },
}));
