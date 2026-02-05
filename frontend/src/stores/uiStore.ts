import { create } from "zustand";

interface UIState {
  isModalOpen: boolean;
  isLoginModalOpen: boolean;
  completedSteps: { [key: number]: boolean }; 

  openModal: () => void;
  closeModal: () => void;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  setStepCompleted: (stepIndex: number, isCompleted: boolean) => void;

}

export const useUIStore = create<UIState>((set) => ({
  isModalOpen: false,
  isLoginModalOpen: false,
  completedSteps: {}, 
  
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
  openLoginModal: () => set({ isLoginModalOpen: true }),
  closeLoginModal: () => set({ isLoginModalOpen: false }),
  setStepCompleted: (stepIndex, isCompleted) =>
    set((state) => ({
      completedSteps: { ...state.completedSteps, [stepIndex]: isCompleted },
    })),
}));
