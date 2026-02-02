import { create } from "zustand";

// 1. API 응답 데이터에 대한 상세 타입 정의
interface ApiSurveyResponse {
  questionId: number;
  selectedOptionId: number | null;
  customText: string;
}

// 2. 4페이지(고정 페이지) 데이터에 대한 상세 타입 정의
interface FixedSurveyResponse {
  characterName: string;
  characterDescription: string;
  relationshipDetail1: string;
  relationshipDetail2: string;
  hasSensitiveEmotion: string;
  emotionalContent: string;
}

interface SurveyData {
  apiResponses: ApiSurveyResponse[]; // any[] 대신 정의된 타입 사용
  fixedResponses: FixedSurveyResponse; // any 대신 정의된 타입 사용
}

interface UIState {
  isModalOpen: boolean;
  completedSteps: { [key: number]: boolean }; 
  
  // [수정] 이미지: 실제 파일(API용) + 미리보기 URL(화면용)
  photoFile: File | null;
  photoUrl: string | null;

  // [수정] 음성: 실제 파일(API용) + 미리보기 URL(화면용) + 파일명
  audioFile: File | null;
  audioUrl: string | null;
  audioName: string | null;

  // 2. 액션 (Actions)
  openModal: () => void;
  closeModal: () => void;
  setStepCompleted: (stepIndex: number, isCompleted: boolean) => void;

  // [수정] 파일 저장 액션
  setPhoto: (file: File | null) => void;
  setAudio: (file: File | null) => void;

  // [추가] 설문 데이터 상태
  surveyData: SurveyData | null;
  setSurveyData: (data: SurveyData) => void;
  
}

export const useUIStore = create<UIState>((set) => ({
  isModalOpen: false,
  completedSteps: {}, 
  
  // 초기값
  photoFile: null,
  photoUrl: null,
  audioFile: null,
  audioUrl: null,
  audioName: null,
  surveyData: null,
  
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
  setStepCompleted: (stepIndex, isCompleted) =>
    set((state) => ({
      completedSteps: { ...state.completedSteps, [stepIndex]: isCompleted },
    })),

  // [수정] 이미지 설정 로직
  // 파일을 받아서 -> 스토어에 File 저장 & URL 생성해서 저장
  setPhoto: (file) => {
    set((state) => {
      // 기존 URL 해제
      if (state.photoUrl) {
        URL.revokeObjectURL(state.photoUrl);
      }

      if (file) {
        const url = URL.createObjectURL(file);
        return { photoFile: file, photoUrl: url };
      }
      return { photoFile: null, photoUrl: null };
    });
  },

  // [수정] 음성 설정 로직
  setAudio: (file) => {
    set((state) => {
      // 기존 URL 해제
      if (state.audioUrl) {
        URL.revokeObjectURL(state.audioUrl);
      }

      if (file) {
        const url = URL.createObjectURL(file);
        return { audioFile: file, audioUrl: url, audioName: file.name };
      }
      return { audioFile: null, audioUrl: null };
    });
  },

  setSurveyData: (data) => set({ surveyData: data }),
}));
