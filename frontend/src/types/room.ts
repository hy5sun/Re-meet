// Room API 관련 타입 정의

export interface CreateRoomRequest {
  totalCuts: number;
  // 나중에 추가될 수 있는 필드들
  // title?: string;
  // maxParticipants?: number;
}

/**
 * 방 생성 응답 (실제 데이터)
 */
export interface RoomData {
  roomCode: string;
}

/**
 * 방 생성 API 응답 (백엔드 래퍼)
 */
export interface CreateRoomResponse {
  status: number;
  message: string;
  data: RoomData;
}

export interface RoomInfo {
  roomCode: string;
  totalCuts: number;
  createdAt?: string;
}
