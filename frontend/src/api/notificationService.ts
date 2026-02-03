// src/api/notificationService.ts (새 파일)
import { apiClient } from './instance';
import Cookies from 'js-cookie';

export interface Invitation {
  invitationId: number;
  roomCode: string;
  roomId: string;
  hostId: string;
  hostNickname: string;
  expiresAt: string;
  createdAt: string;
}

/**
 * SSE 연결 생성
 */
export const createNotificationStream = (
  onInvitation: (invitation: Invitation) => void,
  onError?: (error: Event) => void
): EventSource => {
  const token = Cookies.get('accessToken');
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
  
  // SSE는 URL에 토큰을 쿼리로 전달 (EventSource는 헤더 설정 불가)
  const eventSource = new EventSource(
    `${baseUrl}/api/v1/notifications/stream?token=${token}`
  );

  eventSource.addEventListener('invitation', (event) => {
    try {
      const data = JSON.parse(event.data);
      onInvitation(data);
    } catch (error) {
      console.error('SSE 메시지 파싱 에러:', error);
    }
  });

  eventSource.onerror = (error) => {
    console.error('SSE 연결 에러:', error);
    onError?.(error);
  };

  return eventSource;
};

/**
 * 초대 수락
 */
export const acceptInvitation = async (invitationId: number) => {
  try {
    const response = await apiClient.post(`/invitations/${invitationId}/accept`);
    return response.data.data; // { roomCode }
  } catch (error) {
    console.error('초대 수락 실패:', error);
    throw error;
  }
};

/**
 * 초대 거절
 */
export const rejectInvitation = async (invitationId: number) => {
  try {
    const response = await apiClient.post(`/invitations/${invitationId}/reject`);
    return response.data;
  } catch (error) {
    console.error('초대 거절 실패:', error);
    throw error;
  }
};

/**
 * 알림 목록 조회
 */
export const getNotifications = async () => {
  try {
    const response = await apiClient.get('/notifications');
    return response.data.data; // Invitation[]
  } catch (error) {
    console.error('알림 목록 조회 실패:', error);
    throw error;
  }
};