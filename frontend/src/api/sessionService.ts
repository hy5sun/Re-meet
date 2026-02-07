import { apiClient } from "./instance";

// GET /rooms/{roomCode}/session - 실시간 세션 정보(참가자, 레이어, currentStage 등)
export const getRoomSession = async (roomCode: string) => {
  const response = await apiClient.get(`/rooms/${roomCode}/session`);
  return response.data.data;
};
