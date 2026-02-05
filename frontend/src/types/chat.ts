export type ChatPurpose = "START" | "TALK";

export type ChatRole = "ASSISTANT" | "USER";

export interface ChatSession {
  sessionId: string;
  avatarName: string;
  createdAt: string;
}

export interface ChatMessageResponse {
  messageId: string;
  role: ChatRole;
  content: string;
  sentAt: string;
}
