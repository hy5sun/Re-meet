// src/components/notification/NotificationPanel.tsx (새 파일)
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useSessionStore } from '@/stores/useSessionStore';

export const NotificationPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const navigate = useNavigate();
  const { invitations, accept, reject, fetchInvitations, isLoading } = useNotificationStore();
  const { setRoomCode, setStage } = useSessionStore();

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleAccept = async (invitationId: number) => {
    try {
      const roomCode = await accept(invitationId);
      
      // Session Store에 저장
      setRoomCode(roomCode);
      setStage('waiting-room');
      
      // 대기실로 이동
      navigate('/pre-photo/waiting-room');
      onClose();
    } catch (error) {
      console.error('초대 수락 실패:', error);
      alert('초대 수락에 실패했습니다.');
    }
  };

  const handleReject = async (invitationId: number) => {
    if (!confirm('초대를 거절하시겠습니까?')) return;
    
    try {
      await reject(invitationId);
    } catch (error) {
      console.error('초대 거절 실패:', error);
      alert('초대 거절에 실패했습니다.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">알림</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-gray-400">로딩 중...</div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            알림이 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {invitations.map((invitation) => (
              <div
                key={invitation.invitationId}
                className="p-4 bg-gray-700 rounded-lg"
              >
                <div className="mb-3">
                  <p className="text-white font-semibold mb-1">
                    {invitation.hostNickname}님이 초대했습니다
                  </p>
                  <p className="text-gray-400 text-sm">
                    방 코드: {invitation.roomCode}
                  </p>
                  <p className="text-gray-400 text-xs mt-1">
                    만료: {new Date(invitation.expiresAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleAccept(invitation.invitationId)}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    수락
                  </button>
                  <button
                    onClick={() => handleReject(invitation.invitationId)}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    거절
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};