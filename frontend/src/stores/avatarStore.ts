// src/stores/avatarStore.ts
import { create } from 'zustand';
import { type SurveyQuestion, type ApiAnswer, type FixedSurveyData } from '@/types/avatar';

interface AvatarState {
  // 1. 진행 단계 관리 (Step Management)
  completedSteps: { [key: number]: boolean };

  // 2. 미디어 데이터
  photoUrl: string | null;
  photoFile: File | null;
  audioUrl: string | null;
  audioFile: File | null;
  audioName: string | null;

  // 3. 설문 데이터 (API 원본 + 답변)
  questions: SurveyQuestion[];
  apiAnswers: Record<string, ApiAnswer>;

  // 4. 프로필 데이터
  profile: FixedSurveyData;

  // Actions
  setStepCompleted: (stepIndex: number, isCompleted: boolean) => void;
  
  setPhoto: (url: string | null, file: File | null) => void;
  setAudio: (url: string | null, file: File | null, name: string | null) => void;
  
  setQuestions: (questions: SurveyQuestion[]) => void;
  setApiAnswer: (questionId: string, answer: ApiAnswer) => void;
  setProfile: (profile: Partial<FixedSurveyData>) => void;
  
  resetAvatarData: () => void;

  returnPath: string; // 돌아갈 경로 저장 변수
  setReturnPath: (path: string) => void; // 경로 설정 함수
}

export const useAvatarStore = create<AvatarState>((set) => ({
  // 초기 상태
  completedSteps: {},
  
  photoUrl: null,
  photoFile: null,
  audioUrl: null,
  audioFile: null,
  audioName: null,
  
  questions: [],
  apiAnswers: {},
  profile: {
    characterName: "",
    characterDescription: "",
    memberRole: "",
    avatarRole: "",
    dead: false,
  },

  // Actions
  setStepCompleted: (stepIndex, isCompleted) =>
    set((state) => ({
      completedSteps: { ...state.completedSteps, [stepIndex]: isCompleted },
    })),

  setPhoto: (url, file) => set({ photoUrl: url, photoFile: file }),
  setAudio: (url, file, name) => set({ audioUrl: url, audioFile: file, audioName: name }),
  
  setQuestions: (questions) => set({ questions }),
  
  setApiAnswer: (questionId, answer) => 
    set((state) => ({
      apiAnswers: { ...state.apiAnswers, [questionId]: answer }
    })),

  setProfile: (newProfile) => 
    set((state) => ({
      profile: { ...state.profile, ...newProfile }
    })),

  resetAvatarData: () => set({
    completedSteps: {},
    photoUrl: null,
    photoFile: null,
    audioUrl: null,
    audioFile: null,
    audioName: null,
    questions: [],
    apiAnswers: {},
    profile: {
      characterName: "",
      characterDescription: "",
      memberRole: "",
      avatarRole: "",
      dead: false,
    },
  }),

  returnPath: "/", // 기본값은 홈
  setReturnPath: (path) => set({ returnPath: path }),
}));