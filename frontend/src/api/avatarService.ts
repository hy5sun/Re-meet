import { apiClient } from "./instance";
import type {
  SurveyQuestion,
  AvatarListResponse,
  AvatarDetailResponse,
  AvatarVideoListResponse,
  AvatarVideoDetailResponse,
  AvatarVideoStatusResponse,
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
