﻿﻿// src/stores/useRoomStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

/**
 * 참가자 정보
 * - API 응답의 participants 구조와 동일
 */
export interface Participant {
  id: string;           // UUID
  nickname: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  
  // WebRTC 미디어 상태 (로컬에서 관리)
  stream?: MediaStream;
  audioEnabled: boolean;  // 로컬에서 추적
  videoEnabled: boolean;  // 로컬에서 추적
  
  // 위치 정보 (WebSocket move 이벤트)
  position?: {
    x: number;
    y: number;
  };
}

/**
 * 방 정보
 * - GET /rooms/{roomCode} API 응답 구조
 */
interface RoomInfo {
  roomId: string;              // UUID
  roomCode: string;            // 6자리 (예: "ABC123")
  hostId: string;              // UUID
  // 명세: avatarVideoId, 현재 구현: videoId (둘 다 호환)
  avatarVideoId?: string | null; // UUID (명세 필드)
  videoId?: string | null; // UUID (현재 구현 필드)
  backgroundPreviewId?: string; // UUID (업로드된 배경)
  status: 'WAITING' | 'SELECTING_BG' | 'IN_BOOTH' | 'DECORATING' | 'COMPLETE';
  totalCuts: number;
  createdAt: string;           // ISO 8601
  participants: Participant[];
}

interface RoomState {
  // 방 정보
  roomInfo: RoomInfo | null;
  
  // 현재 사용자 정보
  myUserId: string | null;
  myNickname: string | null;
  
  // 로딩/에러 상태
  isLoading: boolean;
  error: string | null;
  
  // Computed properties
  isHost: () => boolean;
  allReady: () => boolean;
  participantCount: () => number;
  canProceedToNext: () => boolean;
  isFull: () => boolean;

  // Join guard flag (for React StrictMode double-mount prevention)
  hasJoined: boolean;
  setHasJoined: (value: boolean) => void;
  resetHasJoined: () => void;
  
  // Actions - 방 정보 관리
  setRoomInfo: (info: RoomInfo) => void;
  setMyUserId: (userId: string) => void;
  setMyNickname: (nickname: string) => void;
  
  // Actions - 참가자 관리
  updateParticipant: (userId: string, updates: Partial<Participant>) => void;
  addParticipant: (participant: Participant) => void;
  removeParticipant: (userId: string) => void;
  setParticipantReady: (userId: string, ready: boolean) => void;
  setParticipantStream: (userId: string, stream: MediaStream) => void;
  setParticipantPosition: (userId: string, x: number, y: number) => void;
  toggleParticipantAudio: (userId: string) => void;
  toggleParticipantVideo: (userId: string) => void;
  
  // Actions - 상태 관리
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const MAX_PARTICIPANTS = 3; // 최대 인원 수

export const useRoomStore = create<RoomState>()(
  devtools(
    (set, get) => ({
      // 초기 상태
      roomInfo: null,
      myUserId: null,
      myNickname: null,
      isLoading: false,
      error: null,

      // Computed properties
      isHost: () => {
        const { roomInfo, myUserId } = get();
        return roomInfo?.hostId === myUserId;
      },

      allReady: () => {
        const { roomInfo } = get();
        if (!roomInfo || roomInfo.participants.length === 0) return false;
        return roomInfo.participants.every((p) => p.ready);
      },

      participantCount: () => {
        return get().roomInfo?.participants.length || 0;
      },

      canProceedToNext: () => {
        const { isHost, allReady } = get();
        return isHost() && allReady();
      },

      isFull: () => {
        return get().participantCount() >= MAX_PARTICIPANTS;
      },

      // Join guard flag
      hasJoined: false,
      setHasJoined: (value) => set({ hasJoined: value }),
      resetHasJoined: () => set({ hasJoined: false }),

      // Actions - 방 정보 관리
      setRoomInfo: (info) => {
        set((state) => {
          let participants = (info.participants || []).map(p => ({
            ...p,
            nickname: typeof p.nickname === 'string' ? p.nickname : '',
          }));
          let myUserId = state.myUserId;
          const myNickname = state.myNickname;

          // ✅ 기존 참가자들의 connected/stream 상태를 보존하기 위해 맵 생성
          const existingParticipantsMap = new Map<string, Participant>();
          if (state.roomInfo?.participants) {
            state.roomInfo.participants.forEach((p) => {
              existingParticipantsMap.set(p.id, p);
            });
          }

          // hostId가 있고 내 userId가 없으면 (즉, 최초 방 생성자만) hostId를 내 userId로 동기화
          if ((!myUserId || myUserId === '') && info.hostId && participants.length === 0) {
            myUserId = info.hostId;
            set({ myUserId: info.hostId });
            console.log('[RoomStore] myUserId를 hostId로 동기화 (방 생성자):', info.hostId);
          }
          // 내 participant가 여러 번 들어가는 것 방지: 내 id로 된 항목은 모두 제거
          if (myUserId) {
            participants = participants.filter((p) => p.id !== myUserId);
          }
          // participants 정보 로그 출력 (디버깅용)
          console.log('[RoomStore] setRoomInfo participants:', participants);
          if (participants.length > 0) {
            participants.forEach((p, idx) => {
              console.log(`[RoomStore] participant[${idx}]: id=${p.id}, nickname=${p.nickname}, isHost=${p.isHost}, ready=${p.ready}, connected=${p.connected}`);
            });
          } else {
            console.log('[RoomStore] participants is empty');
          }
          // 내 정보가 participants에 없으면 추가 (중복 방지)
          if (typeof myUserId === 'string' && myUserId && !participants.some((p) => p.id === myUserId)) {
            // 기존에 내 정보가 있었으면 connected 상태 유지
            const existingMe = existingParticipantsMap.get(myUserId);
            participants = [
              ...participants,
              {
                id: myUserId,
                nickname: typeof myNickname === 'string' ? myNickname : '',
                isHost: info.hostId === myUserId,
                ready: existingMe?.ready ?? false,
                connected: existingMe?.connected ?? false, // 기존 상태 유지
                audioEnabled: existingMe?.audioEnabled ?? true,
                videoEnabled: existingMe?.videoEnabled ?? true,
                stream: existingMe?.stream, // 기존 스트림 유지
              },
            ];
            console.log('[RoomStore] setRoomInfo: 내 participant 자동 추가');
          }
          // 모든 참가자의 isHost 값을 hostId 기준으로 동기화
          // ✅ connected는 기존에 true였으면 유지 (WebRTC 연결 상태 보존)
          participants = participants.map((p) => {
            const existing = existingParticipantsMap.get(p.id);
            // 기존에 connected가 true였으면 유지, 서버에서 true가 왔어도 유지
            const preservedConnected = existing?.connected === true || p.connected === true;

            if (p.id === myUserId) {
              console.log('[RoomStore][setRoomInfo] 내 participant 처리:', p, 'existing:', existing);
              return {
                ...p,
                isHost: info.hostId === p.id,
                connected: preservedConnected,
                audioEnabled: existing?.audioEnabled ?? (p.audioEnabled === undefined ? true : p.audioEnabled),
                videoEnabled: existing?.videoEnabled ?? (p.videoEnabled === undefined ? true : p.videoEnabled),
                stream: existing?.stream ?? p.stream, // 기존 스트림 유지
              };
            }
            return {
              ...p,
              isHost: info.hostId === p.id,
              connected: preservedConnected,
              audioEnabled: existing?.audioEnabled ?? (p.audioEnabled === undefined ? true : p.audioEnabled),
              videoEnabled: existing?.videoEnabled ?? (p.videoEnabled === undefined ? true : p.videoEnabled),
              stream: existing?.stream ?? p.stream, // 기존 스트림 유지
            };
          });
          console.log('[RoomStore][setRoomInfo] participants(after):', participants);
          return {
            roomInfo: {
              ...info,
              participants,
            },
            error: null,
            // If roomInfo is cleared, reset hasJoined
            hasJoined: info ? state.hasJoined : false,
          };
        });
      },

      setMyUserId: (userId) => {
        set({ myUserId: userId });
      },

      setMyNickname: (nickname) => {
        set({ myNickname: nickname });
      },

      // Actions - 참가자 관리
      updateParticipant: (userId, updates) => {
        set((state) => {
          if (!state.roomInfo) return state;
          
          const participants = state.roomInfo.participants.map((p) =>
            p.id === userId ? { ...p, ...updates } : p
          );
          
          return {
            roomInfo: {
              ...state.roomInfo,
              participants,
            },
          };
        });
      },

      addParticipant: (participant) => {
        set((state) => {
          if (!state.roomInfo) return state;
          
          // 이미 존재하는지 체크
          const exists = state.roomInfo.participants.some(
            (p) => p.id === participant.id
          );
          if (exists) {
            console.warn(`참가자 ${participant.id}는 이미 존재합니다.`);
            return state;
          }
          // nickname 보정
          const safeParticipant = {
            ...participant,
            nickname: typeof participant.nickname === 'string' ? participant.nickname : '',
          };
          return {
            roomInfo: {
              ...state.roomInfo,
              participants: [...state.roomInfo.participants, safeParticipant],
            },
          };
        });
      },

      removeParticipant: (userId) => {
        set((state) => {
          if (!state.roomInfo) return state;
          
          return {
            roomInfo: {
              ...state.roomInfo,
              participants: state.roomInfo.participants.filter(
                (p) => p.id !== userId
              ),
            },
          };
        });
      },

      setParticipantReady: (userId, ready) => {
        get().updateParticipant(userId, { ready });
      },

      setParticipantStream: (userId, stream) => {
        get().updateParticipant(userId, { stream, connected: true });
      },

      setParticipantPosition: (userId, x, y) => {
        get().updateParticipant(userId, { position: { x, y } });
      },

      toggleParticipantAudio: (userId) => {
        set((state) => {
          if (!state.roomInfo) return state;
          
          const participant = state.roomInfo.participants.find(p => p.id === userId);
          if (!participant) return state;
          
          const newAudioEnabled = !participant.audioEnabled;
          
          // 내 스트림이면 실제 트랙도 토글
          if (userId === state.myUserId && participant.stream) {
            participant.stream.getAudioTracks().forEach((track) => {
              track.enabled = newAudioEnabled;
            });
          }
          
          return {
            roomInfo: {
              ...state.roomInfo,
              participants: state.roomInfo.participants.map((p) =>
                p.id === userId ? { ...p, audioEnabled: newAudioEnabled } : p
              ),
            },
          };
        });
      },

      toggleParticipantVideo: (userId) => {
        set((state) => {
          if (!state.roomInfo) return state;
          
          const participant = state.roomInfo.participants.find(p => p.id === userId);
          if (!participant) return state;
          
          const newVideoEnabled = !participant.videoEnabled;
          
          // 내 스트림이면 실제 트랙도 토글
          if (userId === state.myUserId && participant.stream) {
            participant.stream.getVideoTracks().forEach((track) => {
              track.enabled = newVideoEnabled;
            });
          }
          
          return {
            roomInfo: {
              ...state.roomInfo,
              participants: state.roomInfo.participants.map((p) =>
                p.id === userId ? { ...p, videoEnabled: newVideoEnabled } : p
              ),
            },
          };
        });
      },

      // Actions - 상태 관리
      setLoading: (loading) => set({ isLoading: loading }),
      
      setError: (error) => set({ error }),

      reset: () => {
        set({
          roomInfo: null,
          myUserId: null,
          myNickname: null,
          isLoading: false,
          error: null,
          hasJoined: false,
        });
      },
    }),
    { name: 'RoomStore' }
  )
);
