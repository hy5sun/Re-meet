import { apiClient } from "./instance";

/**
 * 사용자 검색
 */
export const searchUsers = async (nickname: string) => {
  try {
    const response = await apiClient.get("/members/search", {
      params: { nickname },
    });
    return response.data.data; // { id, nickname }
  } catch (error) {
    console.error("사용자 검색 실패:", error);
    throw error;
  }
};
