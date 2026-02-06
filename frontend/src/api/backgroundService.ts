import type { RoomBackground } from "@/types/background.ts";
import { apiClient } from "./instance";

export async function getLatestBackground(roomCode: string): Promise<RoomBackground | null> {
  try {
    const res = await apiClient.get(`/rooms/${roomCode}/backgrounds/latest`);
    return res.data?.data ?? null;
  } catch (e : unknown) {
    return null;
  }
}