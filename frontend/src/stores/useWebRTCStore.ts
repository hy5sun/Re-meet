import { create } from 'zustand';

interface PeerState {
  id: string;
  stream?: MediaStream;
  position: { x: number; y: number };
}

interface WebRTCState {
  myStream: MediaStream | null;
  peers: Record<string, PeerState>; // 접속한 친구들의 정보 (ID 기반)
  setMyStream: (stream: MediaStream) => void;
  updatePeerPosition: (id: string, x: number, y: number) => void;
  addPeer: (id: string, stream?: MediaStream) => void;
  removePeer: (id: string) => void;
}

export const useWebRTCStore = create<WebRTCState>((set) => ({
  myStream: null,
  peers: {},
  setMyStream: (stream) => set({ myStream: stream }),
  updatePeerPosition: (id, x, y) =>
    set((state) => ({
      peers: {
        ...state.peers,
        [id]: { ...state.peers[id], position: { x, y } }
      }
    })),
  addPeer: (id, stream) =>
    set((state) => ({
      peers: { ...state.peers, [id]: { id, stream, position: { x: 0, y: 0 } } }
    })),
  removePeer: (id) =>
    set((state) => {
      const newPeers = { ...state.peers };
      delete newPeers[id];
      return { peers: newPeers };
    }),
}));