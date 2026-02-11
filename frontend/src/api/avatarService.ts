import { apiClient } from "./instance";
import type {
  SurveyQuestion,
  AvatarListResponse,
  AvatarDetailResponse,
  AvatarVideoListResponse,
  AvatarVideoDetailResponse,
  AvatarVideoStatusResponse,
  AvatarVoiceResponse,
  AvatarVoiceType,
} from "@/types/avatar";

// ?? ?? ??
export const getSurveyQuestions = async (): Promise<SurveyQuestion[]> => {
  const response = await apiClient.get("/avatars/surveys");
  return response.data.data.questions;
};

// ??? ?? ??
export const createAvatar = async (formData: FormData) => {
  const response = await apiClient.post("/avatars", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data ?? response.data;
};

// ??? ?? ?? (??)
export const getAvatars = async (
  page: number = 1,
  size: number = 10
): Promise<AvatarListResponse> => {
  const response = await apiClient.get(`/avatars?page=${page}&size=${size}`);
  return response.data.data;
};

// ? ??? ?? ?? (?? ????? ??)
export const getMyAvatars = async (
  page: number = 1,
  size: number = 10
): Promise<AvatarListResponse> => {
  const response = await apiClient.get(`/avatars?page=${page}&size=${size}`);
  return response.data.data;
};

// ??? ?? ??
export const getAvatarDetail = async (
  avatarId: string
): Promise<AvatarDetailResponse> => {
  const response = await apiClient.get(`/avatars/${avatarId}`);
  return response.data.data;
};

// ??? ?? ?? (??)
export const getAvatarVoice = async (
  avatarId: string,
  type: AvatarVoiceType
): Promise<AvatarVoiceResponse> => {
  const response = await apiClient.get(`/avatars/${avatarId}/voices`, {
    params: { type },
  });
  return response.data.data;
};

// ??? ??
export const deleteAvatar = async (avatarId: string): Promise<void> => {
  await apiClient.delete(`/avatars/${avatarId}`);
};

// ?? ??? ?? ??
export const getAvatarVideos = async (
  avatarId: string,
  page: number = 1,
  size: number = 4
): Promise<AvatarVideoListResponse> => {
  const response = await apiClient.get(
    `/avatars/${avatarId}/videos?page=${page}&size=${size}`
  );
  return response.data.data;
};

// ??? ?? ?? ??
export const getAvatarVideo = async (
  videoId: string
): Promise<AvatarVideoDetailResponse> => {
  const response = await apiClient.get(`/videos/${videoId}`);
  return response.data.data;
};

// ??? ?? ?? ??
export const getAvatarVideoStatus = async (
  videoId: string
): Promise<AvatarVideoStatusResponse> => {
  const response = await apiClient.get(`/videos/${videoId}/status`);
  return response.data.data;
};

/**
 * [추가] 아바타 영상 생성 요청
 * POST /avatars/{avatarId}/videos
 *
 * AvatarVideoModal의 "포즈 추가하기" 버튼에서 호출
 * 백엔드는 즉시 videoId + PROCESSING 상태를 반환하고,
 * 실제 영상 생성은 FastAPI(Veo3)에서 비동기로 진행됨
 * 반환된 videoId로 GET /videos/{videoId}/status 폴링하여 완료 확인
 */
export const generateAvatarVideo = async (
  avatarId: string
): Promise<{ videoId: string; status: string }> => {
  const response = await apiClient.post(`/avatars/${avatarId}/videos`);
  return response.data.data;
};

/**
 * [추가] 아바타 영상 삭제
 * DELETE /videos/{videoId}
 */
export const deleteAvatarVideo = async (videoId: string): Promise<void> => {
  // apiClient의 baseURL이 이미 '/api/v1'을 포함하고 있으므로 '/videos/${videoId}'만 작성
  await apiClient.delete(`/videos/${videoId}`);
};
