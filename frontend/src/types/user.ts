// src/types/user.ts

export interface UserProfile {
  userEmail: string;
  nickname: string;
}

export interface CompanionSummary {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
}