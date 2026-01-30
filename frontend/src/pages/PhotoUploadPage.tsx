import { useState, useRef, useCallback } from "react";
import { Home, Image as ImageIcon, CheckCircle, XCircle, Crop as CropIcon, RotateCcw, Check, X, ZoomIn, ZoomOut, RectangleHorizontal, RectangleVertical, Square } from "lucide-react";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/stores/uiStore";
import Cropper from "react-easy-crop";
import getCroppedImg, { type PixelCrop } from "@/utils/cropImage";

import good1 from "@/assets/imageGuide/image_good_1.png";
import good2 from "@/assets/imageGuide/image_good_2.png";
import good3 from "@/assets/imageGuide/image_good_3.png";
import good4 from "@/assets/imageGuide/image_good_4.png";
import bad1 from "@/assets/imageGuide/image_bad_1.png";
import bad2 from "@/assets/imageGuide/image_bad_2.png";
import bad3 from "@/assets/imageGuide/image_bad_3.png";
import bad4 from "@/assets/imageGuide/image_bad_4.png";

// 비율 옵션 정의
const ASPECT_RATIOS = [
  { label: "1:1", value: 1, icon: Square },
  { label: "3:4", value: 3 / 4, icon: RectangleVertical },
  { label: "4:3", value: 4 / 3, icon: RectangleHorizontal },
  { label: "9:16", value: 9 / 16, icon: RectangleVertical },
  { label: "16:9", value: 16 / 9, icon: RectangleHorizontal },
];

const PhotoUploadPage = () => {
  const { photoUrl, setPhoto, setStepCompleted } = useUIStore();
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // --- 크롭 기능 관련 상태 (참고 블로그 기반 구현) ---
  const [originalFile, setOriginalFile] = useState<File | null>(null); // 초기화용 원본 파일
  const [isCropping, setIsCropping] = useState(false); // 편집 모드 ON/OFF
  const [crop, setCrop] = useState({ x: 0, y: 0 }); // 크롭 위치 상태
  const [zoom, setZoom] = useState(1); // 기본 1배율
  const [aspect, setAspect] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCrop | null>(null); // 실제 잘라낼 좌표값
  // ---------------------------------------------

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // setPhoto(file);
      // setStepCompleted(0, true);
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      // setPhoto(file);
      // setStepCompleted(0, true);
      processFile(file);
    }
  };

  // 파일 처리 공통 함수
  const processFile = (file: File) => {
    setPhoto(file);
    setOriginalFile(file); // 원본 보관
    setStepCompleted(0, true);
    // 새 파일이 들어오면 크롭 모드는 끄고 값 초기화
    setIsCropping(false);
    setZoom(1);
    setCrop({ x: 0, y: 0 });
    setAspect(1);
  };
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleRemove = () => {
    setPhoto(null);
    setOriginalFile(null);
    setStepCompleted(0, false);
    setIsCropping(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // --- 크롭 관련 핸들러 ---
  
  // 크롭 영역이 바뀔 때마다 실행되어 좌표 저장
  const onCropComplete = useCallback((_: any, croppedAreaPixels: PixelCrop) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // [저장] 버튼: 현재 크롭 영역을 잘라서 저장
  const handleCropSave = async () => {
    if (!photoUrl || !croppedAreaPixels) return;
    try {
      const croppedFile = await getCroppedImg(photoUrl, croppedAreaPixels);
      setPhoto(croppedFile); // 스토어 업데이트
      setIsCropping(false);  // 편집 모드 종료
    } catch (e) {
      console.error(e);
      alert("이미지 자르기에 실패했습니다.");
    }
  };

  // [초기화] 버튼: 원본 파일로 되돌리기
  const handleReset = () => {
    if (originalFile) {
      setPhoto(originalFile); // 스토어의 photoUrl이 원본 이미지 URL로 갱신됩니다.
      setIsCropping(false);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
      setAspect(1);
    }
  };


  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <div className="w-10" />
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
          AI 동반자의 사진을 올려주세요
        </h1>

        <div className="w-full h-full bg-white rounded-[1rem] p-2 md:p-10 shadow-3xl flex flex-col md:flex-row gap-5 text-zinc-900">
          <div className="flex-1 flex flex-col">
            <div
              className={`flex-1 min-h-[280px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-colors relative overflow-hidden bg-zinc-50 ${
                isDragging ? "border-blue-500 bg-blue-50" : "border-zinc-200"
              }`}
              onDragOver={handleDragOver}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {photoUrl ? (
                <div className="relative w-full h-full flex flex-col">
                  {/* === 이미지 편집 화면 === */}
                  {isCropping ? (
                    <div className="flex flex-col w-full h-full">
                      {/* 1. 크롭 영역 */}
                      <div className="relative w-full h-[400px] bg-black rounded-xl overflow-hidden shadow-inner">
                        <Cropper
                          image={photoUrl}
                          crop={crop}
                          zoom={zoom}
                          aspect={aspect}
                          onCropChange={setCrop}
                          onZoomChange={setZoom}
                          onCropComplete={onCropComplete}
                          showGrid={true}
                        />
                      </div>

                      {/* 2. 컨트롤 영역 (비율 선택 + 줌 슬라이더) */}
                      <div className="mt-4 px-2 space-y-4">
                        {/* 비율 선택 버튼 그룹 */}
                        <div className="flex justify-center gap-2">
                          {ASPECT_RATIOS.map((ratio) => (
                            <button
                              key={ratio.label}
                              onClick={() => setAspect(ratio.value)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                                aspect === ratio.value
                                  ? "bg-zinc-800 text-white shadow-md scale-105"
                                  : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                              }`}
                            >
                              <ratio.icon className="w-3 h-3" />
                              {ratio.label}
                            </button>
                          ))}
                        </div>

                        {/* 줌 슬라이더 */}
                        <div className="flex items-center gap-4 px-2">
                          <ZoomOut className="w-5 h-5 text-zinc-400" />
                          <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-labelledby="Zoom"
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                          />
                          <ZoomIn className="w-5 h-5 text-zinc-400" />
                        </div>
                      </div>

                      {/* 3. 하단 액션 버튼 */}
                      <div className="mt-4 flex justify-center gap-3">
                        <button
                          onClick={() => setIsCropping(false)}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors"
                        >
                          <X className="w-4 h-4" /> 취소
                        </button>
                        <button
                          onClick={handleCropSave}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/30 transition-all transform hover:scale-105"
                        >
                          <Check className="w-4 h-4" /> 저장하기
                        </button>
                      </div>
                    </div>
                  ) : (
                    // 2. 결과 확인 모드 (이미지 보기)
                    <div className="relative w-full h-full p-4 flex flex-col items-center justify-center bg-zinc-50">
                      {/* 중요 수정: ImageDisplay 대신 일반 img 태그 사용 
                         object-contain을 적용하여 1:1, 3:4, 16:9 등 어떤 비율이든 
                         잘리지 않고 온전히 화면에 표시되도록 함
                      */}
                      <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-xl bg-zinc-800/5 border border-zinc-100">
                        <img 
                          src={photoUrl} 
                          alt="Uploaded Preview" 
                          className="max-w-full max-h-[500px] object-contain shadow-sm"
                        />
                      </div>

                      {/* 삭제 버튼 */}
                      <button 
                        onClick={handleRemove}
                        className="absolute top-6 right-6 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 transition-colors z-10"
                      >
                        <XCircle className="w-6 h-6" />
                      </button>

                      {/* 하단 컨트롤 (자르기/초기화) */}
                      <div className="absolute bottom-6 flex gap-2">
                         <button
                          onClick={() => setIsCropping(true)}
                          className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-zinc-900/90 hover:bg-black text-white backdrop-blur-sm transition-all shadow-xl hover:-translate-y-0.5"
                        >
                          <CropIcon className="w-4 h-4" /> 자르기 편집
                        </button>
                        <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-white text-zinc-700 border border-zinc-200 shadow-xl"><RotateCcw className="w-4 h-4" /> 초기화</button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // 이미지가 없을 때 업로드 UI
                <>
                  <div className="mb-3 p-3 bg-zinc-100 rounded-full">
                    <ImageIcon className="w-6 h-6 text-zinc-400" />
                  </div>
                  <p className="text-zinc-500 font-medium mb-2 text-sm">Drag & drop to upload</p>
                  <span className="text-zinc-400 text-xs mb-4">OR</span>
                  <Button 
                    variant="secondary" 
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload File
                  </Button>
                </>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileChange} 
              />
            </div>
          </div>

          {/* 가이드 영역 */}
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900 mb-5">Photo Requirements</h3>
              <div className="mb-5 p-5 bg-green-50 rounded-xl border border-green-100">
                <div className="flex items-center gap-3 mb-2 text-green-700 font-bold text-xs">
                  <CheckCircle className="w-3 h-3" />
                  <span>Good Photos</span>
                </div>
                <p className="text-xs text-zinc-600 mb-3 leading-relaxed">
                  정면을 응시하고, 얼굴이 선명하게 나온 독사진을 권장합니다.
                </p>
                <div className="grid grid-cols-4 gap-5">
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={good1} alt="Good example 1" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={good2} alt="Good example 2" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={good3} alt="Good example 3" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={good4} alt="Good example 4" className="w-full h-full object-cover" />
                    </div>
                </div>
              </div>

              <div className="p-5 bg-red-50 rounded-xl border border-red-100">
                <div className="flex items-center gap-3 mb-2 text-red-700 font-bold text-xs">
                  <XCircle className="w-3 h-3" />
                  <span>Bad Photos</span>
                </div>
                 <p className="text-xs text-zinc-600 mb-3 leading-relaxed">
                  단체 사진, 선글라스 착용 사진은 피해주세요.
                </p>
                <div className="grid grid-cols-4 gap-5">
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={bad1} alt="Bad example 1" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={bad2} alt="Bad example 2" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={bad3} alt="Bad example 3" className="w-full h-full object-cover" />
                    </div>
                    <div className="aspect-square bg-zinc-200 rounded-lg overflow-hidden">
                      <img src={bad4} alt="Bad example 4" className="w-full h-full object-cover" />
                    </div>
                </div>
              </div>
            </div>

            <div className="mt-12 flex justify-end">
              <Button 
                variant="primary" 
                className="px-4 py-1 text-xs"
                // 사진이 없거나 크롭 중일 때는 다음 진행 불가
                disabled={!photoUrl || isCropping}
                onClick={() => navigate("/upload/audio")}
              >
                다음으로
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PhotoUploadPage;