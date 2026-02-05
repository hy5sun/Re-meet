import { apiClient} from './instance';
import type { SurveyQuestion, AvatarListResponse, AvatarDetailResponse } from '@/types/avatar';

// 설문 문항 조회
export const getSurveyQuestions = async (): Promise<SurveyQuestion[]> => {
  const response = await apiClient.get('/avatars/surveys');
  return response.data.data.questions;
};

// 아바타 생성 요청
export const createAvatar = async (formData: FormData) => {
  const response = await apiClient.post('/avatars', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
};

// 내 아바타 목록 조회
export const getMyAvatars = async (page: number = 1, size: number = 10): Promise<AvatarListResponse> => {
  const response = await apiClient.get(`/avatars?page=${page}&size=${size}`);
  return response.data.data;
};

// 아바타 상세 조회
export const getAvatarDetail = async (avatarId: string): Promise<AvatarDetailResponse> => {
  const response = await apiClient.get(`/avatars/${avatarId}`);
  return response.data.data;
};

// 아바타 삭제
export const deleteAvatar = async (avatarId: string): Promise<void> => {
  await apiClient.delete(`/avatars/${avatarId}`);
};