﻿﻿﻿// [API] 설문 문항 조회 응답 (GET /avatars/surveys)
export interface SurveyOption {
  optionId: string; // UUID
  content: string;
}

export interface SurveyQuestion {
  questionId: string; // UUID
  title: string;
  required: boolean;
  options: SurveyOption[];
}

// [Store] 프론트엔드 입력용 프로필 데이터 (4페이지)
export interface FixedSurveyData {
  characterName: string;
  characterDescription: string;
  memberRole: string;   // 내 역할 (예: 손녀)
  avatarRole: string;   // 상대 역할 (예: 할머니)
  dead: boolean | null;      // 생존 여부
}

// [Store] 답변 데이터 구조
export interface ApiAnswer {
  questionId: string;
  selectedOptionId: string | null;
  customText: string | null;
}


// [API] 아바타 생성 요청 Body (POST /avatars)
export interface AvatarRequest {
  avatarInfo: Record<string, any>; // 빈 객체 {}
  name: string;
  description: string;
  memberRole: string;
  avatarRole: string;
  dead: boolean;
  answers: {
    questionId: string;
    optionId: string | null;
    subjectiveContent: string | null;
  }[];
}


// ? ??? ?? ?? ?? (GET /avatars)
export interface AvatarSummary {
  avatarId: string;
  name: string;
  description: string;
  imageUrl: string;
  createdAt: string;
}

export interface AvatarListResponse {
  avatars: AvatarSummary[];
  page: number;
  size: number;
  total: number;
}

// ??? ?? ?? ?? (GET /avatars/{avatarId})
export interface AvatarDetailAnswer {
  sortOrder: number;
  question: string;
  answer: string;
}

export interface AvatarDetailResponse {
  avatarId: string;
  name: string;
  description: string;
  avatarRole: string;
  memberRole: string;
  dead: boolean;
  imageUrl: string;
  voiceName: string | null;
  voiceUrl: string | null;
  answers: AvatarDetailAnswer[];
}

// ??? ?? ?? (GET /avatars/{avatarId}/voices?type=...)
export type AvatarVoiceType = "GREETING" | "GETTING_READY" | "ENDING";

export interface AvatarVoiceResponse {
  voiceType: AvatarVoiceType;
  voiceUrl: string;
}

// ?? ?? ?? (?? ?)
export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

// ??? ?? ?? ?
export type AvatarVideoStatus = "PROCESSING" | "COMPLETED" | "FAILED";

// ??? ?? ?? ??? (GET /avatars/{avatarId}/videos)
export interface AvatarVideoItem {
  videoId: string;
  status: AvatarVideoStatus;
  idlePoseUrl: string | null;
  actionPoseUrl: string | null;
}

// ??? ?? ?? ?? (GET /avatars/{avatarId}/videos)
export interface AvatarVideoListResponse {
  videos: AvatarVideoItem[];
  page: number;
  size: number;
  totalElements: number;
}

// ??? ?? ?? ?? (GET /videos/{videoId})
export interface AvatarVideoDetailResponse {
  videoId: string;
  status: AvatarVideoStatus;
  idlePoseUrl: string | null;
  actionPoseUrl: string | null;
}

// ??? ?? ?? ?? (GET /videos/{videoId}/status)
export interface AvatarVideoStatusResponse {
  status: AvatarVideoStatus;
  idlePoseUrl: string | null;
  actionPoseUrl: string | null;
}
