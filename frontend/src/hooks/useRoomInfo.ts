import { useEffect, useState } from 'react';
import { useRoomStore } from '@/stores/useRoomStore';
import { getRoomInfo } from '@/api/roomService';

/**
 * 방 정보 실시간 조회 Hook
 * - 주기적으로 방 정보 갱신
 * - 초기 로딩 시 한 번 조회
 */
export const useRoomInfo = (roomCode: string | null, intervalMs: number = 0) => {
  const { setRoomInfo, setLoading, setError } = useRoomStore();
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    if (!roomCode) return;

    const fetchRoomInfo = async () => {
      try {
        setLoading(true);
        const data = await getRoomInfo(roomCode);
        setRoomInfo(data);
        setError(null);
      } catch (error) {
        console.error('방 정보 불러오기 실패:', error);
        setError('방 정보를 불러올 수 없습니다.');
      } finally {
        setLoading(false);
        setIsInitialLoading(false);
      }
    };

    // 초기 로딩
    fetchRoomInfo();

    // 주기적 갱신 (필요한 경우)
    if (intervalMs > 0) {
      const interval = setInterval(fetchRoomInfo, intervalMs);
      return () => clearInterval(interval);
    }
  }, [roomCode, intervalMs, setRoomInfo, setLoading, setError]);

  return { isInitialLoading };
};