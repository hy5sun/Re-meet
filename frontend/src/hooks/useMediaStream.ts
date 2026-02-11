import { useState, useCallback } from "react";

interface UseMediaStreamReturn {
  stream: MediaStream | null;
  error: string | null;
  isLoading: boolean;
  startStream: (constraints?: MediaStreamConstraints) => Promise<MediaStream | null>;
  stopStream: () => void;
}

/**
 * 미디어 스트림(카메라/마이크) 관리 훅
 */
export const useMediaStream = (): UseMediaStreamReturn => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const startStream = useCallback(
    async (constraints?: MediaStreamConstraints): Promise<MediaStream | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia(
          constraints || {
            video: true,
            audio: true,
          },
        );

        setStream(mediaStream);
        setIsLoading(false);
        return mediaStream;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "미디어 장치 접근 실패";
        console.warn("[useMediaStream] 미디어 스트림 획득 실패:", errorMessage);
        setError(errorMessage);
        setIsLoading(false);
        return null;
      }
    },
    [],
  );

  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  }, [stream]);

  return {
    stream,
    error,
    isLoading,
    startStream,
    stopStream,
  };
};
