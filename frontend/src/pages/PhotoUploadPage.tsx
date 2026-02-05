import { useState, useRef, useCallback } from "react";
import { Home, Image as ImageIcon, CheckCircle, XCircle, Crop as CropIcon, RotateCcw, Check, X, ZoomIn, ZoomOut, RectangleHorizontal, RectangleVertical, Square } from "lucide-react";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import { useNavigate } from "react-router-dom";
import { useAvatarStore } from "@/stores/avatarStore";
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

const ASPECT_RATIOS = [
  { label: "1:1", value: 1, icon: Square },
  { label: "3:4", value: 3 / 4, icon: RectangleVertical },
  { label: "4:3", value: 4 / 3, icon: RectangleHorizontal },
  { label: "9:16", value: 9 / 16, icon: RectangleVertical },
  { label: "16:9", value: 16 / 9, icon: RectangleHorizontal },
];

const PhotoUploadPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const { photoUrl, setPhoto, setStepCompleted } = useAvatarStore();

  const [originalFile, setOriginalFile] = useState<File | null>(null); 
  const [isCropping, setIsCropping] = useState(false); 
  const [crop, setCrop] = useState({ x: 0, y: 0 }); 
  const [zoom, setZoom] = useState(1); 
  const [aspect, setAspect] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCrop | null>(null); 

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) processFile(file);
  };

  const processFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setPhoto(url, file);
    setOriginalFile(file); 
    setStepCompleted(1, true);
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
    setPhoto(null, null);
    setOriginalFile(null);
    setStepCompleted(1, false);
    setIsCropping(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const onCropComplete = useCallback((_: any, croppedAreaPixels: PixelCrop) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    if (!photoUrl || !croppedAreaPixels) return;
    try {
      const croppedFile = await getCroppedImg(photoUrl, croppedAreaPixels);
      const croppedUrl = URL.createObjectURL(croppedFile);
      setPhoto(croppedUrl, croppedFile); 
      setIsCropping(false); 
    } catch (e) {
      console.error(e);
      alert("이미지 자르기에 실패했습니다.");
    }
  };

  const handleReset = () => {
    if (originalFile) {
      const originalUrl = URL.createObjectURL(originalFile);
      setPhoto(originalUrl, originalFile); 
      setIsCropping(false);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
      setAspect(1);
    }
  };

  const move = (path: string) => {
    navigate(path);
  };

  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
       <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />

      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <StepIndicator type="create" steps={[]} currentStep={0} />
        <button
          type="button"
          onClick={() => move("/")}
          className="text-xl font-medium tracking-tighter text-slate-900"
        >
          Re:meet
        </button>
      </nav>

      <header className="relative z-10 flex items-center justify-between px-6 py-3 shrink-0">
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 w-full max-w-5xl mx-auto h-full min-h-0">
        <div className="shrink-0 mb-3 text-center">
          <p className="text-slate-500 text-[0.75rem] font-light tracking-wide">
            가장 자연스러운 표정이 담긴 사진을 골라주세요
          </p>
        </div>

        <div className="w-full flex-1 min-h-0 max-h-[75vh] bg-white/90 backdrop-blur-2xl rounded-[2rem] p-6 shadow-2xl shadow-sky-900/5 border-2 border-white flex flex-col md:flex-row gap-6">
          
          <div className="flex-1 flex flex-col min-h-0">
            <div
              className={`flex-1 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all relative overflow-hidden ${
                isDragging 
                  ? "border-sky-400 bg-sky-50" 
                  : "border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-white"
              }`}
              onDragOver={handleDragOver}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {photoUrl ? (
                <div className="relative w-full h-full flex flex-col bg-white">
                  {isCropping ? (
                    <div className="flex flex-col w-full h-full">
                      <div className="relative flex-1 bg-slate-900 overflow-hidden rounded-xl">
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

                      <div className="shrink-0 p-2 space-y-2 bg-white border-t border-slate-100">
                        <div className="flex justify-center gap-2">
                          {ASPECT_RATIOS.map((ratio) => (
                            <button
                              key={ratio.label}
                              onClick={() => setAspect(ratio.value)}
                              className={`px-2 py-1 rounded-full text-[0.625rem] font-bold transition-all ${
                                aspect === ratio.value
                                  ? "bg-slate-800 text-white shadow-md"
                                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              <ratio.icon className="w-3 h-3 inline mr-1" />
                              {ratio.label}
                            </button>
                          ))}
                        </div>

                        {/* [줌 슬라이더] 드래그 간섭 방지 및 thumb 가시성 확보 */}
                        <div className="flex items-center gap-4 px-4 py-1">
                          <ZoomOut className="w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            onPointerDown={(e) => e.stopPropagation()} // 드래그 이벤트 독립
                            className="flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer accent-sky-500"
                          />
                          <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
                        </div>

                        <div className="flex justify-center gap-2 pt-1">
                          <button onClick={() => setIsCropping(false)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.75rem] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">
                            <X className="w-3 h-3" /> 취소
                          </button>
                          <button onClick={handleCropSave} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.75rem] font-bold bg-sky-500 text-white shadow-md">
                            <Check className="w-3 h-3" /> 저장
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-full h-full p-4 flex flex-col items-center justify-center bg-slate-50/50">
                       <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden rounded-xl bg-white border border-slate-200 shadow-sm">
                        <img 
                          src={photoUrl} 
                          alt="Preview" 
                          className="max-w-full max-h-full object-contain" 
                        />
                      </div>
                      <button 
                        onClick={handleRemove} 
                        className="absolute top-4 right-4 bg-white text-slate-400 p-1.5 rounded-full hover:bg-rose-50 hover:text-rose-500 transition-colors shadow-md border border-slate-100"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                      
                      {/* 자르기 편집 & 초기화 버튼 */}
                      <div className="absolute bottom-6 flex gap-2">
                         <button 
                          onClick={() => setIsCropping(true)} 
                          className="flex items-center gap-2 px-4 py-2 rounded-full text-[0.75rem] font-bold bg-slate-800 text-white shadow-lg hover:scale-105 transition-transform"
                        >
                          <CropIcon className="w-3.5 h-3.5" /> 자르기 편집
                        </button>
                        <button 
                          onClick={handleReset} 
                          className="flex items-center gap-2 px-4 py-2 rounded-full text-[0.75rem] font-bold bg-white text-slate-700 border border-slate-200 shadow-md hover:bg-slate-50"
                        >
                           <RotateCcw className="w-3.5 h-3.5" /> 초기화
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="mb-3 p-3 bg-white rounded-full text-sky-500 shadow-sm border border-sky-100">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <p className="text-slate-600 font-medium text-[0.75rem] mb-1">드래그 또는 클릭하여 업로드</p>
                  <Button 
                    variant="secondary" 
                    onClick={() => fileInputRef.current?.click()} 
                    className="text-[0.625rem] py-1.5 px-3 bg-slate-800 text-white shadow-lg"
                  >
                    파일 찾기
                  </Button>
                </>
              )}
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>
          </div>

          {/* Right: Guide Area */}
          <div className="flex-1 flex flex-col justify-between min-h-0">
            <div className="overflow-y-auto pr-2 custom-scrollbar">
              <span className="block text-[0.625rem] font-bold uppercase tracking-[0.2em] text-sky-600 mb-3">Requirements</span>
              
              <div className="mb-4 p-4 bg-emerald-50/80 rounded-2xl border border-emerald-100">
                <div className="flex items-center gap-1.5 mb-2 text-emerald-700 font-bold text-[0.75rem]">
                  <CheckCircle className="w-3.5 h-3.5" /> Good Photos
                </div>
                <p className="text-[0.625rem] text-slate-600 mb-3 leading-relaxed">
                  정면을 응시하고, 얼굴이 선명하게 나온 독사진을 권장합니다.
                </p>
                <div className="grid grid-cols-4 gap-2">
                    {[good1, good2, good3, good4].map((src, i) => (
                        <div key={i} className="aspect-square bg-white rounded-lg overflow-hidden border border-emerald-100/50 shadow-sm">
                             <img src={src} alt="good" className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
              </div>

              <div className="p-4 bg-rose-50/80 rounded-2xl border border-rose-100">
                <div className="flex items-center gap-1.5 mb-2 text-rose-700 font-bold text-[0.75rem]">
                  <XCircle className="w-3.5 h-3.5" /> Bad Photos
                </div>
                 <p className="text-[0.625rem] text-slate-600 mb-3 leading-relaxed">
                  단체 사진, 선글라스, 마스크 착용 사진은 피해주세요.
                </p>
                <div className="grid grid-cols-4 gap-2">
                    {[bad1, bad2, bad3, bad4].map((src, i) => (
                        <div key={i} className="aspect-square bg-white rounded-lg overflow-hidden border border-rose-100/50 shadow-sm">
                             <img src={src} alt="bad" className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end shrink-0">
              <Button 
                variant="primary" 
                className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-600 shadow-xl text-sm font-bold"
                disabled={!photoUrl || isCropping}
                onClick={() => navigate("/upload/audio")}
              >
                다음 단계로
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PhotoUploadPage;