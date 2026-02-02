import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, UserPlus } from 'lucide-react';
import Button from '@/components/common/Button';
import IconButton from '@/components/common/IconButton';
import { usePrePhotoStore, type PrePhotoUser } from '@/stores/prePhotoStore';
import InviteModal from '@/components/modals/InviteModal';

export default function PrePhotoWaitingRoom() {
  const navigate = useNavigate();
  const { users, setUsers } = usePrePhotoStore();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const initialUsers: PrePhotoUser[] = [
      { id: 'host', name: 'User 1', isReady: false, isHost: true, imageUrl: '/mock/user1.jpg' },
    ];
    setUsers(initialUsers);
  }, [setUsers]);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false,
        });
        streamRef.current = stream;
        videoRefs.current.forEach((videoEl) => {
          if (videoEl) {
            videoEl.srcObject = stream;
            videoEl.onloadedmetadata = () => {
              videoEl.play().catch(() => {});
            };
          }
        });
      } catch (err) {
        console.error('카메라 접근 실패:', err);
      }
    };

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!streamRef.current) return;
    videoRefs.current.forEach((videoEl) => {
      if (videoEl && videoEl.srcObject !== streamRef.current) {
        videoEl.srcObject = streamRef.current;
        videoEl.onloadedmetadata = () => {
          videoEl.play().catch(() => {});
        };
      }
    });
  }, [users]);

  return (
    <div className="h-screen w-full bg-[#2A2D34] text-white flex flex-col font-sans overflow-hidden p-6 md:p-10">
      <div className="shrink-0">
        <div className="relative flex items-center justify-center">
          <h1 className="text-[#3b82f6] text-xl font-bold text-center w-full">대기실</h1>
          <IconButton onClick={() => navigate('/')} className="absolute right-0 hover:bg-white/10">
            <Home className="w-8 h-8 text-[#3b82f6]" />
          </IconButton>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {users.map((user) => (
            <div key={user.id} className="px-6 py-2 bg-white text-zinc-900 rounded-full font-bold text-sm shadow-lg">
              {user.name}
            </div>
          ))}
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="px-5 py-2 bg-[#3b82f6] text-white rounded-full font-bold flex items-center gap-2 hover:bg-blue-500 transition-colors shadow-lg text-sm"
          >
            <UserPlus size={16} /> Invite
          </button>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center overflow-hidden relative mt-6 min-h-0">
        <div className="absolute right-6 bottom-6 w-40 flex items-end">
          <Button
            className="bg-[#3b82f6] hover:bg-blue-500 text-white w-full py-4 rounded-full text-xl font-black shadow-xl shadow-blue-900/20 active:scale-95 transition-all"
            onClick={() => navigate('/pre-photo/select-bg')}
          >
            Start
          </Button>
        </div>
        <div className="grid grid-cols-2 grid-rows-2 gap-x-2 gap-y-3 w-full h-full max-w-5xl place-items-stretch mx-auto">
          {Array.from({ length: 4 }).map((_, idx) => {
            const user = users[idx];
            const cardBg = user ? 'bg-zinc-800' : 'bg-[#14171D]';
            return (
              <div
                key={user?.id ?? `slot-${idx}`}
                className={`relative rounded-[20px] overflow-hidden ${cardBg} shadow-2xl border border-white/5 w-full max-h-full aspect-[4/3] flex items-center justify-center`}
              >
                  {user ? (
                    <>
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute bottom-6 left-8 font-bold text-xl">{user.name}</div>
                      {user.isReady && (
                        <div className="absolute bottom-6 right-8 text-[#3b82f6] font-black text-2xl italic tracking-tighter">
                          Ready!
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-[#3B3F47] font-bold">친구를 추가해 보세요</div>
                  )}
                </div>
            );
          })}
        </div>
      </main>

      <InviteModal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} />
    </div>
  );
}

