import axiosInstance from "./instance";
import type { CreateRoomRequest, CreateRoomResponse } from "@/types/room";

/**
 * 방 생성 API
 * @param totalCuts 총 컷 수
 * @returns roomCode (6자리 방 코드)
 */
export const createRoom = async (totalCuts: number): Promise<string> => {
  const response = await axiosInstance.post<CreateRoomResponse>(
    "/api/v1/rooms",
    {
      totalCuts,
    } as CreateRoomRequest,
  );

  console.log("📡 [Room API] 전체 응답:", response);
  console.log("📡 [Room API] 응답 데이터:", response.data);
  console.log("📡 [Room API] 실제 데이터:", response.data.data);
  console.log("📡 [Room API] roomCode:", response.data.data.roomCode);

  return response.data.data.roomCode;
};

/**
 * 방 정보 조회 (필요 시 추가)
 */
// export const getRoomInfo = async (roomCode: string): Promise<RoomInfo> => {
//   const response = await axiosInstance.get<RoomInfo>(`/rooms/${roomCode}`);
//   return response.data;
// };
