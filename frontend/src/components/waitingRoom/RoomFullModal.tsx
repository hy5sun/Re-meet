import React from 'react';
import Button from '@/components/common/Button';

interface RoomFullModalProps {
  onGoHome: () => void;
}

export const RoomFullModal: React.FC<RoomFullModalProps> = ({ onGoHome }) => {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[200]">
      <div className="bg-white/90 backdrop-blur-xl rounded-[2rem] p-8 max-w-md text-center shadow-2xl">
        <div className="text-6xl mb-4">🚫</div>
        <h2 className="text-2xl font-black text-zinc-900 mb-4">
          방 인원이 가득 찼습니다
        </h2>
        <p className="text-zinc-600 mb-6">
          현재 방에 더 이상 입장할 수 없습니다.
          <br />
          다른 방을 찾아보시거나 새로운 방을 만들어주세요.
        </p>
        <Button
          onClick={onGoHome}
          className="w-full px-6 py-4 bg-[#3b82f6] text-white rounded-full hover:bg-blue-500 font-bold text-lg"
        >
          홈으로 가기
        </Button>
      </div>
    </div>
  );
};

export default RoomFullModal;