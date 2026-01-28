/**
 * 미디어 스트림 관리 훅
 * - 카메라/마이크 접근
 * - 디바이스 목록 조회
 * - 디바이스 전환
 * - 스트림 시작/중지
 */

import { useEffect, useState } from 'react';

export const useMediaStream = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * 디바이스 목록 가져오기
   */
  const getDevices = async () => {
    try {
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      setDevices(deviceList);
      console.log('[MediaStream] 디바이스 목록:', deviceList.length);
      return deviceList;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      console.error('[MediaStream] 디바이스 조회 실패:', err);
      throw err;
    }
  };

  /**
   * 스트림 시작
   */
  const startStream = async (constraints?: MediaStreamConstraints) => {
    setIsLoading(true);
    setError(null);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia(
        constraints || {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        }
      );

      setStream(mediaStream);
      console.log('[MediaStream] 스트림 시작:', {
        video: mediaStream.getVideoTracks().length,
        audio: mediaStream.getAudioTracks().length,
      });

      // 디바이스 목록 업데이트
      await getDevices();

      return mediaStream;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      console.error('[MediaStream] 스트림 시작 실패:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 스트림 중지
   */
  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop();
        console.log('[MediaStream] Track 중지:', track.kind);
      });
      setStream(null);
    }
  };

  /**
   * 디바이스 전환
   */
  const switchDevice = async (deviceId: string, kind: 'video' | 'audio') => {
    if (!stream) {
      console.warn('[MediaStream] 스트림이 없습니다.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints =
        kind === 'video'
          ? {
              video: {
                deviceId: { exact: deviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: stream.getAudioTracks().length > 0,
            }
          : {
              video: stream.getVideoTracks().length > 0,
              audio: { deviceId: { exact: deviceId } },
            };

      stopStream();
      await startStream(constraints);
      console.log('[MediaStream] 디바이스 전환 완료:', kind, deviceId);
    } catch (err) {
      console.error('[MediaStream] 디바이스 전환 실패:', err);
      throw err;
    }
  };

  /**
   * 오디오 트랙 음소거 토글
   */
  const toggleAudio = () => {
    if (!stream) return;

    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      console.log('[MediaStream] 오디오:', audioTrack.enabled ? '켜짐' : '꺼짐');
      return audioTrack.enabled;
    }
  };

  /**
   * 비디오 트랙 토글
   */
  const toggleVideo = () => {
    if (!stream) return;

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      console.log('[MediaStream] 비디오:', videoTrack.enabled ? '켜짐' : '꺼짐');
      return videoTrack.enabled;
    }
  };

  /**
   * 컴포넌트 언마운트 시 스트림 정리
   */
  useEffect(() => {
    return () => {
      stopStream();
    };
  }, []);

  return {
    stream,
    error,
    devices,
    isLoading,
    getDevices,
    startStream,
    stopStream,
    switchDevice,
    toggleAudio,
    toggleVideo,
  };
};
