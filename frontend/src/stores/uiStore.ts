import { create } from "zustand";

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

  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
  setStepCompleted: (stepIndex, isCompleted) =>
    set((state) => ({
      completedSteps: { ...state.completedSteps, [stepIndex]: isCompleted },
    })),

  // [수정] 이미지 설정 로직
  // 파일을 받아서 -> 스토어에 File 저장 & URL 생성해서 저장
  setPhoto: (file) => {
    if (file) {
      const url = URL.createObjectURL(file);
      set({ photoFile: file, photoUrl: url });
    } else {
      set({ photoFile: null, photoUrl: null });
    }
  },

  // [수정] 음성 설정 로직
  setAudio: (file) => {
    if (file) {
      const url = URL.createObjectURL(file);
      set({ audioFile: file, audioUrl: url, audioName: file.name });
    } else {
      set({ audioFile: null, audioUrl: null, audioName: null });
    }
  },
}));