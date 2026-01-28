import { useState } from 'react';
import Button from '@/components/common/Button';
import { X } from 'lucide-react';
import { usePrePhotoStore } from '@/stores/prePhotoStore';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InviteModal({ isOpen, onClose }: InviteModalProps) {
  const { users, addUser, removeUser } = usePrePhotoStore();
  const [name, setName] = useState('');
  const maxUsers = 4;
  const canAdd = users.length < maxUsers;

  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed || !canAdd) return;

    addUser({
      id: `user-${Date.now()}`,
      name: trimmed,
      isReady: false,
      isHost: false,
      imageUrl: '/mock/user.jpg',
    });
    setName('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[100]" onClick={onClose}>
      <div
        className="bg-white/78 backdrop-blur-3xl rounded-[2rem] p-6 w-full max-w-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] relative border border-white/70"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-8 right-10 text-zinc-400 hover:text-zinc-600 transition-colors">
          <X className="w-8 h-8" />
        </button>

        <h2 className="text-[#3b82f6] text-2xl font-black mb-10 text-center uppercase tracking-tight">
          친구 초대하기
        </h2>

        <div className="space-y-4 mb-6">
          <input
            type="text"
            placeholder="이름을 입력하세요"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            className="w-full p-4 rounded-2xl bg-white/50 border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-lg placeholder:text-zinc-400"
          />
          <textarea
            placeholder="초대내용을 입력하세요"
            className="w-full p-4 h-24 rounded-2xl bg-white/50 border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none text-lg placeholder:text-zinc-400"
          />

          <div className="flex gap-3 flex-wrap pt-2">
            {users.map((user) => (
              <div key={user.id} className="flex items-center gap-2 px-5 py-2 bg-white rounded-full shadow-sm border border-zinc-100 font-bold text-zinc-700">
                {user.name}
                {!user.isHost && (
                  <button
                    type="button"
                    onClick={() => removeUser(user.id)}
                    className="text-zinc-400 hover:text-zinc-600"
                    aria-label="remove"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <Button variant="secondary" className="rounded-full px-12 py-4 bg-white border-zinc-200 font-bold text-lg" onClick={onClose}>
            닫기
          </Button>
          <Button
            variant="primary"
            className="rounded-full px-12 py-4 bg-[#3b82f6] border-none font-bold text-lg shadow-lg shadow-blue-200"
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
