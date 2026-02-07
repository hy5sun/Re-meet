// src/api/roomService.ts
/**
 * 단색 배경 설정
 */
export const setRoomBackgroundColor = async (
  roomCode: string,
  colorCode: string,
) => {
  try {
    const response = await apiClient.post(
      `/rooms/${roomCode}/backgrounds/color`,
      { colorCode },
    );
    return response.data.data;
  } catch (error) {
    // 예외 처리: 색상 코드 누락, 방 없음 등
    if (typeof error === "object" && error !== null && "response" in error) {
      const errorData = (error as any).response?.data;
      if (errorData) throw new Error(errorData.message || "배경 설정 실패");
    }
    throw error;
  }
};

/**
 * 이미지 배경 업로드
 */
export const uploadRoomBackgroundImage = async (
  roomCode: string,
  file: File,
) => {
  const formData = new FormData();
  formData.append("file", file);
  try {
    const response = await apiClient.post(
      `/rooms/${roomCode}/backgrounds/upload`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return response.data.data;
  } catch (error) {
    // 예외 처리: 파일 크기, 타입, 방 없음 등
    if (typeof error === "object" && error !== null && "response" in error) {
      const errorData = (error as any).response?.data;
      if (errorData) throw new Error(errorData.message || "배경 업로드 실패");
    }
    throw error;
  }
};

/**
 * 배경 목록 조회
 */
export const getRoomBackgrounds = async (roomCode: string) => {
  try {
    const response = await apiClient.get(`/rooms/${roomCode}/backgrounds`);
    return response.data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * 현재(최신) 배경 조회
 */
export const getLatestRoomBackground = async (roomCode: string) => {
  try {
    const response = await apiClient.get(
      `/rooms/${roomCode}/backgrounds/latest`,
    );
    return response.data.data;
  } catch (error) {
    throw error;
  }
};
import { apiClient } from "./instance";

/**
 * 방 생성
 *
 * [변경] videoId 파라미터 추가
 * - videoId가 있으면 → 백엔드에서 해당 영상을 재사용 (새로 생성하지 않음)
 * - videoId가 없으면 → 기존처럼 백엔드에서 새 영상 자동 생성
 *
 * prePhoto_1_SelectAIpartner.tsx에서 모달을 통해 선택된 videoId를 전달
 */
export const createRoom = async (data: {
  avatarId: string;
  videoId?: string | null;
  backgroundPreviewId?: string | null;
  totalCuts: number;
}) => {
  try {
    const response = await apiClient.post("/rooms", data);
    return response.data.data.roomCode; // "ABC123"
  } catch (error) {
    console.error("방 생성 실패:", error);
    throw error;
  }
};

/**
 * 방 정보 조회
 */
export const getRoomInfo = async (roomCode: string) => {
  try {
    const response = await apiClient.get(`/rooms/${roomCode}`);
    return response.data.data;
  } catch (error) {
    console.error("방 정보 조회 실패:", error);
    throw error;
  }
};

/**
 * 초대 보내기
 */
export const sendInvitation = async (
  roomCode: string,
  targetMemberId: string,
) => {
  try {
    const response = await apiClient.post(`/rooms/${roomCode}/invitations`, {
      targetMemberId,
    });
    return response.data.data; // { invitationId, expiresAt }
  } catch (error) {
    console.error("초대 보내기 실패:", error);

    // 에러 메시지 파싱
    if (typeof error === "object" && error !== null && "response" in error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const errorData = (error as any).response?.data;
      if (errorData) {
        switch (errorData.message) {
          case "이미 초대를 보냈습니다.":
            throw new Error("DUPLICATE_INVITATION");
          case "이미 참여 중인 사용자입니다.":
            throw new Error("ALREADY_PARTICIPANT");
          case "방 인원이 초과되었습니다.":
            throw new Error("ROOM_FULL");
          case "권한이 없습니다.":
            throw new Error("UNAUTHORIZED");
          default:
            throw new Error(errorData.message);
        }
      }
    }

    throw error;
  }
};

/**
 * 중간 결과물 업로드 (원본)
 * - 재촬영 시 빠른 피드백용
 * - 방장만 호출 가능
 */
export const uploadCutOriginal = async (
  roomCode: string,
  imageFile: File,
) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  try {
    const response = await apiClient.post(
      `/rooms/${roomCode}/cuts`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return response.data.data;
  } catch (error) {
    if (typeof error === "object" && error !== null && "response" in error) {
      const errorData = (error as any).response?.data;
      if (errorData) {
        throw new Error(errorData.message || "촬영 이미지 업로드 실패");
      }
    }
    throw error;
  }
};

/**
 * 중간 결과물 업로드 (화질 향상)
 * - 최종 사진 선택 시 사용
 * - AI 업스케일링 적용
 * - 방장만 호출 가능
 */
export const uploadCutEnhanced = async (
  roomCode: string,
  imageFile: File,
) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  try {
    const response = await apiClient.post(
      `/rooms/${roomCode}/cuts/enhance`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return response.data.data;
  } catch (error) {
    if (typeof error === "object" && error !== null && "response" in error) {
      const errorData = (error as any).response?.data;
      if (errorData) {
        throw new Error(errorData.message || "화질 향상 이미지 업로드 실패");
      }
    }
    throw error;
  }
};

/**
 * 중간 결과물 조회
 * - 모든 참가자가 호출 가능
 * - 최신 촬영 결과 확인용
 */
export const getRoomCuts = async (roomCode: string) => {
  try {
    const response = await apiClient.get(`/rooms/${roomCode}/cuts`);
    return response.data.data;
  } catch (error) {
    if (typeof error === "object" && error !== null && "response" in error) {
      const errorData = (error as any).response?.data;
      if (errorData) {
        throw new Error(errorData.message || "촬영 결과 조회 실패");
      }
    }
    throw error;
  }
};

// ── 최종 결과물 API ──

export type ShootResultItem = {
  resultId: string;
  roomId: string;
  memberId: string;
  finalImageUrl: string | null;
  timelapseUrl: string | null;
  createdAt: string;
};

export type RoomShootResult = {
  roomId: string;
  timelapseUrl: string | null;
  participants: ShootResultItem[];
};

/**
 * 최종 이미지 업로드
 * - 모든 참가자가 각자 업로드 가능
 */
export const uploadFinalImage = async (
  roomCode: string,
  imageFile: File,
): Promise<ShootResultItem> => {
  const formData = new FormData();
  formData.append("finalImage", imageFile);

  const response = await apiClient.post(
    `/rooms/${roomCode}/complete/image`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data.data;
};

/**
 * 최종 결과물 조회 (전체 참가자)
 */
export const getShootResult = async (
  roomCode: string,
): Promise<RoomShootResult> => {
  const response = await apiClient.get(`/rooms/${roomCode}/result`);
  return response.data.data;
};

/**
 * 내 최종 결과물 조회
 */
export const getMyShootResult = async (
  roomCode: string,
): Promise<ShootResultItem | null> => {
  const response = await apiClient.get(`/rooms/${roomCode}/result/me`);
  return response.data.data;
};
