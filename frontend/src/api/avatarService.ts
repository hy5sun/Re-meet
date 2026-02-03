import { apiClient} from './instance';
import type { SurveyQuestion } from '@/types/avatar';

// 1. 설문 문항 조회
export const getSurveyQuestions = async (): Promise<SurveyQuestion[]> => {
  const response = await apiClient.get('/avatars/surveys');
  console.log("🔥 API 전체 응답:", response);
  console.log("🔥 response.data:", response.data);
  return response.data.data.questions;
};

// 2. 아바타 생성 요청
export const createAvatar = async (formData: FormData) => {
  const response = await apiClient.post('/avatars', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};