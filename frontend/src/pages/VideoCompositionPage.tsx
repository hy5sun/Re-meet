import React from 'react';
import { VideoComposition } from '@/components/media/VideoComposition.tsx';

export const VideoCompositionPage: React.FC = () => {
  const [recordingStream, setRecordingStream] = React.useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = React.useState(false);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const recordedChunksRef = React.useRef<Blob[]>([]);

  const handleRecordingReady = (stream: MediaStream) => {
    setRecordingStream(stream);
    console.log('[Page] Recording stream ready');
  };

  const startRecording = () => {
    if (!recordingStream) {
      alert('먼저 합성을 시작해주세요');
      return;
    }

    try {
      const recorder = new MediaRecorder(recordingStream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 5000000, // 5Mbps
      });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `composition_${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        recordedChunksRef.current = [];
      };

      recorder.start(100); // 100ms마다 데이터 수집
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      console.log('[Page] Recording started');
    } catch (err) {
      console.error('[Page] Recording failed:', err);
      alert('녹화 시작 실패: ' + (err instanceof Error ? err.message : '알 수 없는 오류'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      console.log('[Page] Recording stopped');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">
          실시간 영상 합성
        </h1>

        {/* 합성 컴포넌트 */}
        <VideoComposition
          backgroundVideoUrl="/final_video.webm"
          onRecordingReady={handleRecordingReady}
        />

        {/* 녹화 컨트롤 */}
        <div className="mt-8 p-4 bg-gray-800 rounded-lg">
          <h2 className="text-xl font-semibold text-white mb-4">녹화</h2>
          <div className="flex gap-2">
            <button
              onClick={startRecording}
              disabled={!recordingStream || isRecording}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded transition"
            >
              녹화 시작
            </button>
            <button
              onClick={stopRecording}
              disabled={!isRecording}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded transition"
            >
              녹화 중지
            </button>
          </div>
          {isRecording && (
            <div className="mt-3 text-red-400 flex items-center gap-2">
              <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
              녹화 중...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};