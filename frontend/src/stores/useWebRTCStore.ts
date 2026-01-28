import { create } from 'zustand';
import type { ISignalingService } from '@/services/signaling';
import { PeerConnection } from '@/utils/webrtc/PeerConnection';

interface PeerState {
  id: string;
  stream?: MediaStream;
  position: { x: number; y: number };
  connection?: PeerConnection;
  connectionState: RTCPeerConnectionState;
}

interface WebRTCState {
  myStream: MediaStream | null;
  peers: Record<string, PeerState>;
  roomId: string | null;
  userId: string | null;
  isConnected: boolean;
  signalingService: ISignalingService | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;

  // 연결 관리
  joinRoom: (
    roomId: string,
    userId: string,
    signalingService: ISignalingService
  ) => Promise<void>;
  leaveRoom: () => void;

  // 스트림 관리
  setMyStream: (stream: MediaStream) => void;
  addPeer: (id: string, stream?: MediaStream) => void;
  updatePeerStream: (id: string, stream: MediaStream) => void;
  updatePeerConnectionState: (id: string, state: RTCPeerConnectionState) => void;
  removePeer: (id: string) => void;

  // 미디어 제어
  toggleAudio: () => void;
  toggleVideo: () => void;

  // 위치 관리
  updatePeerPosition: (id: string, x: number, y: number) => void;

  // WebRTC 연결 관리
  createPeerConnection: (peerId: string) => PeerConnection;
  handleOffer: (peerId: string, offer: RTCSessionDescriptionInit) => Promise<void>;
  handleAnswer: (peerId: string, answer: RTCSessionDescriptionInit) => Promise<void>;
  handleIceCandidate: (peerId: string, candidate: RTCIceCandidateInit) => Promise<void>;
}

export const useWebRTCStore = create<WebRTCState>((set, get) => ({
  myStream: null,
  peers: {},
  roomId: null,
  userId: null,
  isConnected: false,
  signalingService: null,
  isAudioEnabled: true,
  isVideoEnabled: true,

  /**
   * 방 입장
   */
  joinRoom: async (roomId, userId, signalingService) => {
    console.log(`[WebRTC Store] 방 입장: ${roomId}, 사용자: ${userId}`);

    // 시그널링 서버 연결
    await signalingService.connect(roomId, userId);

    set({
      roomId,
      userId,
      isConnected: true,
      signalingService,
    });

    // Peer 참가 이벤트 리스너
    signalingService.onPeerJoin(async (peerId) => {
      console.log(`[WebRTC Store] 새 Peer 참가: ${peerId}`);

      const { myStream } = get();
      if (!myStream) {
        console.warn('[WebRTC Store] 로컬 스트림이 없습니다.');
        return;
      }

      // PeerConnection 생성 및 Offer 전송
      const pc = get().createPeerConnection(peerId);
      pc.addStream(myStream);

      const offer = await pc.createOffer();
      signalingService.sendOffer(peerId, offer);
    });

    // Peer 퇴장 이벤트 리스너
    signalingService.onPeerLeave((peerId) => {
      console.log(`[WebRTC Store] Peer 퇴장: ${peerId}`);
      get().removePeer(peerId);
    });

    // 시그널링 메시지 리스너
    signalingService.onMessage(async (message) => {
      console.log(`[WebRTC Store] 메시지 수신:`, message.type, message.senderId);

      if (message.type === 'offer') {
        await get().handleOffer(message.senderId, message.payload.sdp);
      } else if (message.type === 'answer') {
        await get().handleAnswer(message.senderId, message.payload.sdp);
      } else if (message.type === 'ice-candidate') {
        await get().handleIceCandidate(message.senderId, message.payload.candidate);
      }
    });
  },

  /**
   * 방 퇴장
   */
  leaveRoom: () => {
    console.log('[WebRTC Store] 방 퇴장');

    const { peers, signalingService } = get();

    // 모든 PeerConnection 종료
    Object.values(peers).forEach((peer) => {
      peer.connection?.close();
      peer.stream?.getTracks().forEach((track) => track.stop());
    });

    // 시그널링 서버 연결 종료
    signalingService?.disconnect();

    set({
      peers: {},
      roomId: null,
      userId: null,
      isConnected: false,
      signalingService: null,
    });
  },

  /**
   * 로컬 스트림 설정
   */
  setMyStream: (stream) => {
    console.log('[WebRTC Store] 로컬 스트림 설정');
    set({ myStream: stream, isAudioEnabled: true, isVideoEnabled: true });
  },

  /**
   * 오디오 토글
   */
  toggleAudio: () => {
    const { myStream } = get();
    if (!myStream) return;

    const audioTrack = myStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      set({ isAudioEnabled: audioTrack.enabled });
      console.log('[WebRTC Store] 오디오:', audioTrack.enabled ? '켜짐' : '꺼짐');
    }
  },

  /**
   * 비디오 토글
   */
  toggleVideo: () => {
    const { myStream } = get();
    if (!myStream) return;

    const videoTrack = myStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      set({ isVideoEnabled: videoTrack.enabled });
      console.log('[WebRTC Store] 비디오:', videoTrack.enabled ? '켜짐' : '꺼짐');
    }
  },

  /**
   * Peer 추가
   */
  addPeer: (id, stream) =>
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: {
          id,
          stream,
          position: { x: 0, y: 0 },
          connectionState: 'new',
        },
      },
    })),

  /**
   * Peer 스트림 업데이트
   */
  updatePeerStream: (id, stream) =>
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], stream },
      },
    })),

  /**
   * Peer 연결 상태 업데이트
   */
  updatePeerConnectionState: (id, connectionState) =>
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], connectionState },
      },
    })),

  /**
   * Peer 제거
   */
  removePeer: (id) =>
    set((state) => {
      const peer = state.peers[id];
      peer?.connection?.close();
      peer?.stream?.getTracks().forEach((track) => track.stop());

      const newPeers = { ...state.peers };
      delete newPeers[id];
      return { peers: newPeers };
    }),

  /**
   * Peer 위치 업데이트
   */
  updatePeerPosition: (id, x, y) =>
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], position: { x, y } },
      },
    })),

  /**
   * PeerConnection 생성
   */
  createPeerConnection: (peerId: string) => {
    const pc = new PeerConnection();
    const { signalingService, myStream } = get();

    // ICE Candidate 전송
    pc.onIceCandidate((candidate) => {
      signalingService?.sendIceCandidate(peerId, candidate);
    });

    // 원격 스트림 수신
    pc.onTrack((stream) => {
      console.log(`[WebRTC Store] Peer ${peerId}의 스트림 수신`);
      get().updatePeerStream(peerId, stream);
    });

    // 연결 상태 추적
    pc.onConnectionStateChange((state) => {
      console.log(`[WebRTC Store] Peer ${peerId} 연결 상태: ${state}`);
      get().updatePeerConnectionState(peerId, state);
    });

    // Peer 추가
    set((state) => ({
      peers: {
        ...state.peers,
        [peerId]: {
          id: peerId,
          position: { x: 0, y: 0 },
          connection: pc,
          connectionState: 'new',
        },
      },
    }));

    return pc;
  },

  /**
   * Offer 처리
   */
  handleOffer: async (peerId: string, offer: RTCSessionDescriptionInit) => {
    console.log(`[WebRTC Store] Offer 처리: ${peerId}`);

    const { peers, myStream, signalingService } = get();

    // PeerConnection이 없으면 생성
    let pc = peers[peerId]?.connection;
    if (!pc) {
      pc = get().createPeerConnection(peerId);
      if (myStream) {
        pc.addStream(myStream);
      }
    }

    // Offer 설정 및 Answer 생성
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    signalingService?.sendAnswer(peerId, answer);
  },

  /**
   * Answer 처리
   */
  handleAnswer: async (peerId: string, answer: RTCSessionDescriptionInit) => {
    console.log(`[WebRTC Store] Answer 처리: ${peerId}`);

    const { peers } = get();
    const pc = peers[peerId]?.connection;

    if (pc) {
      await pc.setRemoteDescription(answer);
    }
  },

  /**
   * ICE Candidate 처리
   */
  handleIceCandidate: async (peerId: string, candidate: RTCIceCandidateInit) => {
    console.log(`[WebRTC Store] ICE Candidate 처리: ${peerId}`);

    const { peers } = get();
    const pc = peers[peerId]?.connection;

    if (pc) {
      await pc.addIceCandidate(candidate);
    }
  },
}));