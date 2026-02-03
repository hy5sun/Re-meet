// src/components/notification/NotificationBadge.tsx (새 파일)
import React, { useEffect, useState } from 'react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { NotificationPanel } from './NotificationPanel';
import { Bell } from 'lucide-react'; // 또는 다른 아이콘

export const NotificationBadge: React.FC = () => {
  const { getUnreadCount, connect, disconnect } = useNotificationStore();
  const [showPanel, setShowPanel] = useState(false);
  const unreadCount = getUnreadCount();

  // SSE 연결
  useEffect(() => {
    connect();
    return () => disconnect();
  }, []);

  return (
    <>
      <button
        onClick={() => setShowPanel(true)}
        className="relative p-2 text-gray-400 hover:text-white transition-colors"
      >
        <Bell size={24} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showPanel && <NotificationPanel onClose={() => setShowPanel(false)} />}
    </>
  );
};