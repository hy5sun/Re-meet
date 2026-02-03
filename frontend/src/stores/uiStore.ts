import { create } from "zustand";

interface UIState {
  isModalOpen: boolean;
  completedSteps: { [key: number]: boolean }; 

  openModal: () => void;
  closeModal: () => void;
  setStepCompleted: (stepIndex: number, isCompleted: boolean) => void;

}

export const useUIStore = create<UIState>((set) => ({
  isModalOpen: false,
  completedSteps: {}, 
  
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
  setStepCompleted: (stepIndex, isCompleted) =>
    set((state) => ({
      completedSteps: { ...state.completedSteps, [stepIndex]: isCompleted },
    })),
}));
