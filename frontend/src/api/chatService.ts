import { apiClient } from "./instance";
import type { ChatMessageResponse, ChatPurpose, ChatSession } from "@/types/chat";

export const createChatSession = async (
  avatarId: string,
): Promise<ChatSession> => {
  const response = await apiClient.post("/chats/sessions", { avatarId });
  return response.data.data;
};

export const sendChatMessage = async (
  sessionId: string,
  purpose: ChatPurpose,
  content?: string | null,
): Promise<ChatMessageResponse> => {
  const payload =
    purpose === "START"
      ? { purpose, content: content ?? null }
      : { purpose, content: content ?? "" };

  const response = await apiClient.post(
    `/chats/sessions/${sessionId}/messages`,
    payload,
  );
  return response.data.data;
};
