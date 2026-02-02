import { useEffect, useState } from "react";
import Button from "@/components/common/Button";
import { X } from "lucide-react";
import { usePrePhotoStore } from "@/stores/prePhotoStore";

interface InviteModalProps {
  // 모달 열림 여부 (부모에서 제어)
  isOpen: boolean;
  // 모달 닫기 핸들러
  onClose: () => void;
}

export default function InviteModal({ isOpen, onClose }: InviteModalProps) {
  // 유저 목록/추가/삭제는 prePhotoStore에서 관리
  const { users, addUser, removeUser } = usePrePhotoStore();

  // 이름 입력값 상태
  const [name, setName] = useState("");

  // 초대 가능한 최대 인원
  const maxUsers = 4;
  const canAdd = users.length < maxUsers;

  useEffect(() => {
    // 모달이 닫히면 입력값 초기화
    if (!isOpen) {
      setName("");
    }
  }, [isOpen]);

  // 확인 버튼/엔터 입력 시 유저 추가
  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed || !canAdd) return;

    // API 연동 전 임시 목업 유저 추가
    addUser({
      id: `user-${Date.now()}`,
      name: trimmed,
      isReady: false,
      isHost: false,
      imageUrl: "/mock/user.jpg",
    });

    setName("");
    onClose();
  };

  // 닫힌 상태에서는 렌더링하지 않음
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      {/* 모달 내부 클릭 시 오버레이 닫힘 이벤트 전파 방지 */}
      <div
        className="relative w-full max-w-xl rounded-3xl border border-white/70 bg-white/78 p-6 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] backdrop-blur-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-10 top-8 text-zinc-400 transition-colors hover:text-zinc-600"
          aria-label="close invite modal"
        >
          <X className="h-8 w-8" />
        </button>

        <h2 className="mb-10 text-center text-2xl font-black uppercase tracking-tight text-[#3b82f6]">
          친구 초대하기
        </h2>

        <div className="mb-6 space-y-4">
          <input
            type="text"
            placeholder="이름을 입력하세요"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAdd();
            }}
            className="w-full rounded-2xl border border-zinc-200 bg-white/50 p-4 text-lg placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />

          {/* 텍스트 영역은 현재 UI만 있고 저장 로직은 없음 */}
          <textarea
            placeholder="초대내용을 입력하세요"
            className="h-24 w-full resize-none rounded-2xl border border-zinc-200 bg-white/50 p-4 text-lg placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />

          <div className="flex flex-wrap gap-3 pt-2">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-2 rounded-full border border-zinc-100 bg-white px-5 py-2 font-bold text-zinc-700 shadow-sm"
              >
                {user.name}
                {!user.isHost && (
                  <button
                    type="button"
                    onClick={() => removeUser(user.id)}
                    className="text-zinc-400 hover:text-zinc-600"
                    aria-label="remove invited user"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center gap-4">
          <Button
            variant="secondary"
            className="rounded-full border-zinc-200 bg-white px-12 py-4 text-lg font-bold"
            onClick={onClose}
          >
            닫기
          </Button>
          <Button
            variant="primary"
            className="rounded-full border-none bg-[#3b82f6] px-12 py-4 text-lg font-bold shadow-lg shadow-blue-200"
            onClick={handleAdd}
            disabled={!canAdd || !name.trim()}
          >
            확인
          </Button>
        </div>

        {!canAdd && (
          <p className="mt-4 text-center text-sm text-zinc-500">최대 4명까지 추가할 수 있어요.</p>
        )}
      </div>
    </div>
  );
}
