import { X } from "lucide-react";

interface JoinRoomModalProps {
  // 모달 열림 여부 (부모에서 제어)
  isOpen: boolean;
  // 모달 닫기 핸들러
  onClose: () => void;
  // 방 코드 입력값 (부모에서 제어)
  value: string;
  // 방 코드 변경 핸들러
  onChange: (value: string) => void;
  // 확인 버튼 클릭 시 호출되는 콜백
  onConfirm: () => void;
}

export default function JoinRoomModal({ isOpen, onClose, value, onChange, onConfirm }: JoinRoomModalProps) {
  // 확인 버튼/엔터 입력 공통 처리
  const handleConfirm = () => {
    const trimmedCode = value.trim();
    if (!trimmedCode) return;

    onConfirm();
  };

  // 닫힌 상태에서는 렌더링하지 않음
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/35 px-6"
      onClick={onClose}
    >
      {/* 모달 내부 클릭 시 오버레이 닫힘 이벤트 전파 방지 */}
      <div
        className="relative w-full max-w-md rounded-2xl border border-white/70 bg-white/78 p-6 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] backdrop-blur-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-6 top-6 text-zinc-400 transition-colors hover:text-zinc-700"
          aria-label="close join room modal"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="mb-8 text-center text-2xl font-black tracking-tight text-sky-600">
          방 입장하기
        </h2>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleConfirm();
          }}
          placeholder="방 코드를 입력하세요"
          className="mb-6 w-full rounded-2xl border border-zinc-200 bg-white/50 p-4 text-lg text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
        />

        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-zinc-200 bg-white px-8 py-3 font-bold text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            닫기
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!value.trim()}
            className="rounded-full border-none bg-sky-500 px-8 py-3 font-bold text-white shadow-lg shadow-sky-200 transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
