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