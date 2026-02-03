import { useState, useRef, useCallback } from "react";
import { Home, Music, Upload, XCircle, Mic, CheckCircle, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import AudioWaveform from "@/components/common/AudioWaveform";
import { useAvatarStore } from "@/stores/avatarStore";
import { cropAudio } from "@/utils/audio";

const AudioUploadPage = () => {
  const { audioUrl, audioFile, audioName, setAudio, setStepCompleted } = useAvatarStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const trimRangeRef = useRef<{ start: number; end: number } | null>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("audio/")) {
      const url = URL.createObjectURL(file);
      setAudio(url, file, file.name); // [변경] URL, File, Name 함께 저장
      trimRangeRef.current = null;
      setStepCompleted(1, true); // 1단계(업로드) 완료 마킹
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("audio/")) {
      const url = URL.createObjectURL(file);
      setAudio(url, file, file.name); // [변경] URL, File, Name 함께 저장
      trimRangeRef.current = null;
      setStepCompleted(1, true);
    }
  };

  const handleRemove = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl); // 기존 URL 해제
    setAudio(null, null, null);
    trimRangeRef.current = null;
    setStepCompleted(1, false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRegionChange = useCallback((start: number, end: number) => {
    // 유효한 범위인지 확인 (end > start)
    if (end > start) {
      trimRangeRef.current = { start, end };
    }
  }, []);

  const handleNext = useCallback(async () => {
    if (!audioFile) {
      console.warn("No audio file selected");
      return;
    }

    setIsProcessing(true);

    try {
      // ref에서 최신 값을 가져옴
      const currentTrimRange = trimRangeRef.current;

      // 구간 선택 있는 경우 크롭 진행
      if (currentTrimRange && currentTrimRange.end > currentTrimRange.start) {
        console.log(`Cropping audio: ${currentTrimRange.start}s ~ ${currentTrimRange.end}s`);
        
        const croppedBlob = await cropAudio(audioFile, currentTrimRange.start, currentTrimRange.end);
        const croppedFile = new File([croppedBlob], `trimmed_${audioFile.name}`, {
          type: "audio/wav",
          lastModified: Date.now(),
        });

        // 잘린 파일로 교체
        const croppedUrl = URL.createObjectURL(croppedFile);
        if (audioUrl) URL.revokeObjectURL(audioUrl);

        setAudio(croppedUrl, croppedFile, croppedFile.name);
      } else {
        console.log("Using original audio file");
      }
      
      setStepCompleted(1, true);
      
      await new Promise(resolve => setTimeout(resolve, 150));
      
      navigate("/survey");
    } catch (error) {
      console.error("Audio processing failed:", error);
      alert("오디오 편집 중 오류가 발생했습니다.");
    } finally {
      setIsProcessing(false);
    }
  }, [audioFile, navigate, setAudio, setStepCompleted]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <StepIndicator 
          steps={["업로드", "설문", "결과 확인"]} 
          currentStep={0} 
        />
        
        <IconButton onClick={() => navigate("/")}>
          <Home className="w-6 h-6" />
        </IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start pt-8 px-4 w-full max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">
          AI 동반자의 음성을 올려주세요
        </h1>

        <div className="w-full h-full bg-white rounded-2xl p-2 md:p-10 shadow-3xl flex flex-col md:flex-row gap-5 text-zinc-900">
          <div className="flex-1 flex flex-col">
            <div
              className={`flex-1 min-h-125 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-colors relative overflow-hidden bg-zinc-50 ${
                isDragging ? "border-blue-500 bg-blue-50" : "border-zinc-200"
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {audioUrl ? (
                <div className="flex flex-col items-center gap-4 p-4">
                  <div className="w-24 h-24 bg-zinc-900 rounded-2xl flex items-center justify-center shadow-xl">
                    <Music className="w-10 h-10 text-white" />
                  </div>
                  <p className="font-bold text-lg text-zinc-800 break-all text-center px-4">{audioName}</p>
                  <button onClick={handleRemove} className="text-zinc-400 hover:text-red-500 flex items-center gap-2">
                    <XCircle className="w-5 h-5" /> Remove File
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-4 p-4 bg-zinc-100 rounded-full">
                    <Upload className="w-8 h-8 text-zinc-400" />
                  </div>
                  <p className="text-zinc-500 font-medium mb-2">Drag & drop audio file</p>
                  <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                    Upload File
                  </Button>
                </>
              )}
              <input type="file" ref={fileInputRef} className="hidden" accept="audio/*" onChange={handleFileChange} />
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-8">
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 mb-2">
                    <Mic className="w-5 h-5 text-blue-600" />
                    <h3 className="text-xl font-bold">Audio Editing</h3>
                </div>
                {audioUrl ? (
                    <AudioWaveform url={audioUrl} onRegionChange={handleRegionChange} />
                ) : (
                    <div className="w-full h-32 bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-400 text-sm">
                        파일을 업로드하면 편집 도구가 나타납니다.
                    </div>
                )}
            </div>

            <div className="p-5 bg-zinc-50 rounded-xl border border-zinc-100">
                <h4 className="font-bold mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" /> Good Audio
                </h4>
                <ul className="text-sm text-zinc-600 list-disc list-inside space-y-2">
                    <li className="font-semibold text-blue-600">2분 이내의 목소리 파일을 권장합니다.</li>
                    <li>주변 소음이 적고 목소리가 선명한 파일</li>
                    <li>최소 10초 이상의 발화가 포함된 파일</li>
                </ul>
            </div>

            <div className="flex items-center justify-end gap-6 pt-4 border-t border-zinc-100">
              <button className="text-zinc-500 underline text-sm font-medium" onClick={() => navigate("/survey")}>
                음성이 필요 없나요? 건너뛰기
              </button>
              
              {/* Button에 onClick={handleNext} 연결 및 로딩 상태 처리 */}
              <Button 
                variant="primary" 
                className="px-8 py-3 w-32"
                disabled={!audioUrl || isProcessing} 
                onClick={handleNext}
              >
                {isProcessing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "다음으로"
                )}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AudioUploadPage;