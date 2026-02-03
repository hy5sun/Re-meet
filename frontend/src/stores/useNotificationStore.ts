import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Invitation } from '@/api/notificationService';
import {
  createNotificationStream,
  acceptInvitation,
  rejectInvitation,
  getNotifications,
} from '@/api/notificationService';

interface NotificationState {
  // 알림 목록
  invitations: Invitation[];
  
  // SSE 연결
  eventSource: EventSource | null;
  isConnected: boolean;
  
  // 로딩
  isLoading: boolean;
  
  // Actions
  connect: () => void;
  disconnect: () => void;
  addInvitation: (invitation: Invitation) => void;
  removeInvitation: (invitationId: number) => void;
  accept: (invitationId: number) => Promise<string>; // roomCode 반환
  reject: (invitationId: number) => Promise<void>;
  fetchInvitations: () => Promise<void>;
  
  // Getters
  getUnreadCount: () => number;
}

export const useNotificationStore = create<NotificationState>()(
  devtools(
    (set, get) => ({
      // 초기 상태
      invitations: [],
      eventSource: null,
      isConnected: false,
      isLoading: false,

      // SSE 연결
      connect: () => {
        if (get().eventSource) {
          console.warn('Already connected to notification stream');
          return;
        }

        const eventSource = createNotificationStream(
          (invitation) => {
            console.log('📬 새 초대 받음:', invitation);
            get().addInvitation(invitation);
          },
          (error) => {
            console.error('SSE 에러:', error);
            set({ isConnected: false });
          }
        );

        set({ eventSource, isConnected: true });
      },

      // SSE 연결 종료
      disconnect: () => {
        const { eventSource } = get();
        if (eventSource) {
          eventSource.close();
          set({ eventSource: null, isConnected: false });
        }
      },

      // 초대 추가
      addInvitation: (invitation) => {
        set((state) => ({
          invitations: [invitation, ...state.invitations],
        }));
      },

      // 초대 제거
      removeInvitation: (invitationId) => {
        set((state) => ({
          invitations: state.invitations.filter(
            (inv) => inv.invitationId !== invitationId
          ),
        }));
      },

      // 초대 수락
      accept: async (invitationId) => {
        try {
          const data = await acceptInvitation(invitationId);
          get().removeInvitation(invitationId);
          return data.roomCode;
        } catch (error) {
          console.error('초대 수락 실패:', error);
          throw error;
        }
      },

      // 초대 거절
      reject: async (invitationId) => {
        try {
          await rejectInvitation(invitationId);
          get().removeInvitation(invitationId);
        } catch (error) {
          console.error('초대 거절 실패:', error);
          throw error;
        }
      },

      // 알림 목록 가져오기
      fetchInvitations: async () => {
        set({ isLoading: true });
        try {
          const invitations = await getNotifications();
          set({ invitations });
        } catch (error) {
          console.error('알림 목록 조회 실패:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      // 읽지 않은 알림 수
      getUnreadCount: () => {
        return get().invitations.length;
      },
    }),
    { name: 'NotificationStore' }
  )
);