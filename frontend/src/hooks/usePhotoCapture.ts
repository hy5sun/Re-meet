/**
 * usePhotoCapture Hook
 * Canvas에서 사진 캡처 및 영상 녹화 로직
 */

import { useRef, useCallback } from 'react';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';
import type { CapturedMedia, CaptureOptions, DownloadOptions } from '@/types/photobooth';

export const usePhotoCapture = (canvasRef: React.RefObject<HTMLCanvasElement>) => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);

  const { addCapturedMedia, setIsRecording, mode } = usePhotoBoothStore();

  /**
   * Canvas에서 사진 캡처
   */
  const capturePhoto = useCallback(
    (options: Partial<CaptureOptions> = {}) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        console.error('[PhotoCapture] Canvas not found');
        return;
      }

      try {
        // Canvas를 Blob으로 변환
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              console.error('[PhotoCapture] Failed to create blob');
              return;
            }

            const id = `photo-${Date.now()}`;
            const url = URL.createObjectURL(blob);

            const media: CapturedMedia = {
              id,
              type: 'photo',
              timestamp: Date.now(),
              blob,
              thumbnailUrl: url,
              downloadUrl: url,
            };

            addCapturedMedia(media);
            console.log('[PhotoCapture] Photo captured:', id);
          },
          'image/png',
          options.quality || 0.95
        );
      } catch (err) {
        console.error('[PhotoCapture] Capture error:', err);
      }
    },
    [canvasRef, addCapturedMedia]
  );

  /**
   * 영상 녹화 시작
   */
  const startRecording = useCallback(
    (options: Partial<CaptureOptions> = {}) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        console.error('[PhotoCapture] Canvas not found');
        return;
      }

      // 기존 녹화 중지
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        console.log('[PhotoCapture] 기존 녹화 중지');
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
      }

      try {
        // Canvas에서 MediaStream 생성
        const stream = canvas.captureStream(30); // 30fps

        // MediaRecorder 생성
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9',
          videoBitsPerSecond: options.videoBitrate || 5000000, // 5Mbps
        });

        recordedChunksRef.current = [];
        recordingStartTimeRef.current = Date.now();

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
            console.log('[PhotoCapture] Data chunk received:', e.data.size, 'bytes');
          }
        };

        recorder.onstop = () => {
          console.log('[PhotoCapture] onstop event fired');
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          const id = `video-${Date.now()}`;
          const url = URL.createObjectURL(blob);
          const duration = (Date.now() - recordingStartTimeRef.current) / 1000;

          const media: CapturedMedia = {
            id,
            type: 'video',
            timestamp: Date.now(),
            blob,
            thumbnailUrl: url, // 영상의 첫 프레임을 썸네일로 사용하려면 별도 로직 필요
            downloadUrl: url,
            duration,
          };

          addCapturedMedia(media);
          setIsRecording(false);
          console.log('[PhotoCapture] Video recorded:', id, `${duration.toFixed(1)}s`);
        };

        recorder.onerror = (e) => {
          console.error('[PhotoCapture] MediaRecorder error:', e);
          setIsRecording(false);
        };

        recorder.start(100); // 100ms마다 데이터 수집
        mediaRecorderRef.current = recorder;
        setIsRecording(true);

        console.log('[PhotoCapture] Recording started, state:', recorder.state);

        // 최대 녹화 시간 제한 (옵션)
        if (options.videoDuration) {
          setTimeout(() => {
            stopRecording();
          }, options.videoDuration * 1000);
        }
      } catch (err) {
        console.error('[PhotoCapture] Recording error:', err);
        setIsRecording(false);
      }
    },
    [canvasRef, addCapturedMedia, setIsRecording]
  );

  /**
   * 영상 녹화 중지
   */
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      console.log('[PhotoCapture] Recording stopped - state will be updated in onstop event');
    } else {
      // MediaRecorder가 없거나 이미 중지된 경우 상태만 업데이트
      console.log('[PhotoCapture] Recording already stopped or not started');
      setIsRecording(false);
    }
  }, [setIsRecording]);

  /**
   * 미디어 다운로드
   */
  const downloadMedia = useCallback((media: CapturedMedia, options: DownloadOptions = {}) => {
    const { filename, format } = options;

    const extension = media.type === 'photo' ? (format || 'png') : 'webm';
    const defaultFilename = `${media.type}_${new Date(media.timestamp).toISOString().replace(/[:.]/g, '-')}.${extension}`;

    const a = document.createElement('a');
    a.href = media.downloadUrl;
    a.download = filename || defaultFilename;
    a.click();

    console.log('[PhotoCapture] Downloaded:', defaultFilename);
  }, []);

  /**
   * 카운트다운 후 촬영 (사진 모드 전용)
   * 녹화 시작 → 카운트다운 3-2-1 → 사진 캡처 → 녹화 중지
   */
  const capturePhotoWithCountdown = useCallback(() => {
    const { startCountdown, stopCountdown } = usePhotoBoothStore.getState();

    console.log('[PhotoCapture] 카운트다운과 동시에 녹화 시작');
    
    // 1. 먼저 녹화 시작 (카운트다운 과정을 녹화)
    startRecording({ videoDuration: undefined });
    
    // 2. 카운트다운 시작
    startCountdown(() => {
      console.log('[PhotoCapture] Countdown complete, capturing photo');
      
      // 3. 카운트다운 완료 → 사진 캡처
      setTimeout(() => {
        console.log('[PhotoCapture] Capturing photo');
        capturePhoto();
        
        // 4. 1초 후 녹화 중지 (사진 촬영 순간 포함)
        setTimeout(() => {
          console.log('[PhotoCapture] Stopping recording');
          if (mediaRecorderRef.current) {
            console.log('[PhotoCapture] MediaRecorder state before stop:', mediaRecorderRef.current.state);
          }
          stopRecording();
        }, 1000);
      }, 100);
      
      stopCountdown();
    });
  }, [capturePhoto, startRecording, stopRecording]);

  /**
   * 카운트다운 후 영상 녹화 시작 (영상 모드 전용)
   */
  const startVideoWithCountdown = useCallback(() => {
    const { startCountdown, stopCountdown } = usePhotoBoothStore.getState();

    startCountdown(() => {
      // 카운트다운 완료 → 영상 녹화 시작
      startRecording({ videoDuration: undefined });
      stopCountdown();
    });
  }, [startRecording]);

  return {
    capturePhoto,
    startRecording,
    stopRecording,
    downloadMedia,
    capturePhotoWithCountdown,
    startVideoWithCountdown,
  };
};
