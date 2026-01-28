import { create } from "zustand";
import type { ISignalingService } from "@/services/signaling";
import { SignalingFactory } from "@/services/signaling";
import { PeerConnection } from "@/utils/webrtc/PeerConnection";
import type { LayerInfo } from "@/services/signaling/types";

interface PeerState {
  id: string;
  nickname: string;
  stream?: MediaStream;
  position: { x: number; y: number };
  ready: boolean;
  connection?: PeerConnection;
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
  signalingService: ISignalingService | null;

  // 미디어 상태
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;

  // 레이어 정보
  layers: LayerInfo[];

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
}

export const useWebRTCStore = create<WebRTCState>((set, get) => ({
  // 초기 상태
  myUserId: "",
  myNickname: "",
  roomCode: "",
  myStream: null,
  peers: {},
  isConnected: false,
  signalingService: null,
  isAudioEnabled: true,
  isVideoEnabled: true,
  layers: [],

  setMyStream: (stream) => set({ myStream: stream }),

  setUserInfo: (userId, nickname) =>
    set({ myUserId: userId, myNickname: nickname }),

  /**
   * 방 입장
   */
  joinRoom: async (roomCode: string, userId: string, nickname: string) => {
    const service = SignalingFactory.create();

    // 시그널링 이벤트 리스너 등록
    service.onPeerJoin((peerId, peerNickname) => {
      console.log(`✅ Peer 참가: ${peerId} (${peerNickname})`);
      get().addPeer(peerId, peerNickname);

      // 새로운 Peer에게 Offer 전송
      get().createPeerConnection(peerId);
    });

    service.onPeerLeave((peerId) => {
      console.log(`❌ Peer 퇴장: ${peerId}`);
      get().removePeer(peerId);
    });

    service.onMessage((message) => {
      const { type, senderId, payload } = message;

      if (type === "offer") {
        get().handleOffer(senderId, payload);
      } else if (type === "answer") {
        get().handleAnswer(senderId, payload);
      } else if (type === "ice-candidate") {
        get().handleIceCandidate(senderId, payload);
      }
    });

    service.onMove((data) => {
      if (data.userId !== userId) {
        get().updatePeerPosition(data.userId, data.x, data.y);
      }
    });

    service.onReady((data) => {
      if (data.userId !== userId) {
        get().updatePeerReady(data.userId, data.ready);
      }
    });

    service.onZIndex((data) => {
      set({ layers: data.layers });
    });

    // 시그널링 서버 연결
    await service.connect(roomCode, userId, nickname);

    set({
      roomCode,
      myUserId: userId,
      myNickname: nickname,
      signalingService: service,
      isConnected: true,
    });
  },

  /**
   * 방 퇴장
   */
  leaveRoom: () => {
    const { signalingService, peers } = get();

    // 모든 Peer Connection 종료
    Object.values(peers).forEach((peer) => {
      peer.connection?.close();
    });

    // 시그널링 연결 종료
    signalingService?.disconnect();

    set({
      peers: {},
      isConnected: false,
      signalingService: null,
      roomCode: "",
    });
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
          position: { x: 0, y: 0 },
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
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], stream },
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
    const { myStream, signalingService, peers } = get();

    if (!myStream || !signalingService) {
      console.error("❌ Stream 또는 Signaling Service가 없습니다.");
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

      if (state === "failed" || state === "disconnected") {
        get().removePeer(peerId);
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
    const { myStream, signalingService, peers } = get();

    if (!myStream || !signalingService) return;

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
        if (state === "failed" || state === "disconnected") {
          get().removePeer(senderId);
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
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    signalingService.sendAnswer(senderId, answer);
  },

  /**
   * Answer 수신 처리
   */
  handleAnswer: async (senderId: string, answer: RTCSessionDescriptionInit) => {
    const peer = get().peers[senderId];

    if (peer?.connection) {
      await peer.connection.setRemoteDescription(answer);
    }
  },

  /**
   * ICE Candidate 수신 처리
   */
  handleIceCandidate: async (
    senderId: string,
    candidate: RTCIceCandidateInit,
  ) => {
    const peer = get().peers[senderId];

    if (peer?.connection) {
      await peer.connection.addIceCandidate(candidate);
    }
  },

  /**
   * 오디오 토글
   */
  toggleAudio: () => {
    const { myStream, isAudioEnabled } = get();

    if (myStream) {
      myStream.getAudioTracks().forEach((track) => {
        track.enabled = !isAudioEnabled;
      });
      set({ isAudioEnabled: !isAudioEnabled });
    }
  },

  /**
   * 비디오 토글
   */
  toggleVideo: () => {
    const { myStream, isVideoEnabled } = get();

    if (myStream) {
      myStream.getVideoTracks().forEach((track) => {
        track.enabled = !isVideoEnabled;
      });
      set({ isVideoEnabled: !isVideoEnabled });
    }
  },

  /**
   * 위치 이동 전송
   */
  sendMove: (x, y) => {
    const { signalingService } = get();
    signalingService?.sendMove(x, y);
  },

  /**
   * 준비 상태 전송
   */
  sendReady: (ready) => {
    const { signalingService } = get();
    signalingService?.sendReady(ready);
  },

  /**
   * 레이어 순서 업데이트
   */
  updateLayers: (layers) => {
    const { signalingService } = get();
    signalingService?.sendZIndex(layers);
    set({ layers });
  },
}));
