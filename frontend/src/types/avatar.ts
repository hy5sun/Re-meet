// [API] 설문 문항 조회 응답 (GET /avatars/surveys)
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

// 내 아바타 목록 조회 응답 (GET /avatars)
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

// 2. [API] 아바타 상세 조회 응답 (GET /avatars/{avatarId})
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

// 3. [API] 공통 응답 래퍼 (필요 시)
export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}