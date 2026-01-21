import { useUIStore } from "@/stores/uiStore";

const ModalButton = () => {
  const { isModalOpen, openModal, closeModal } = useUIStore();

  return (
    <>
      <button
        onClick={openModal}
        className="mt-6 w-full rounded-xl border border-zinc-700 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800"
      >
        모달 열기 (Zustand)
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-white">
              Zustand Modal
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              전역 상태(Zustand)로 제어되는 모달입니다.
            </p>

            <button
              onClick={closeModal}
              className="mt-6 w-full rounded-lg bg-sky-600 py-2 font-semibold text-white hover:bg-sky-500"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ModalButton;
