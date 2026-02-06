import { useState, useRef, useCallback } from "react";
import { Home, Image as ImageIcon, CheckCircle, XCircle, Crop as CropIcon, RotateCcw, Check, X, ZoomIn, ZoomOut, RectangleHorizontal, RectangleVertical, Square } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion"; // [Motion] 추가
import Cropper from "react-easy-crop";

import Button from "@/components/common/Button";
import StepIndicator from "@/components/common/StepIndicator";
import { useAvatarStore } from "@/stores/avatarStore";
import getCroppedImg, { type PixelCrop } from "@/utils/cropImage";

// 이미지 애셋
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

  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
      {/* 배경 노이즈 필터 (Landing 통일) */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />

      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <StepIndicator type="create" steps={[]} currentStep={0} />
        <button
          type="button"
          onClick={() => navigate("/")}
          className="text-xl font-medium tracking-tighter text-slate-900/80 hover:text-sky-600 transition-colors"
        >
          Re:meet
        </button>
      </nav>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 w-full max-w-5xl mx-auto h-full min-h-0">
        {/* [Motion] 상단 가이드 문구 */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="shrink-0 mb-4 text-center"
        >
          <span className="mt-16 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1">Step 01</span>
          <p className="text-slate-500 text-[0.75rem] font-light tracking-wide">
            가장 자연스러운 표정이 담긴 사진을 골라주세요
          </p>
        </motion.div>

        {/* [Motion] 메인 카드 컨테이너 (Glassmorphism 강화) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="w-full flex-1 min-h-0 max-h-[75vh] bg-white/60 backdrop-blur-2xl rounded-[2.5rem] p-6 shadow-2xl shadow-sky-900/5 border border-white flex flex-col md:flex-row gap-8"
        >
          
          {/* Left: Upload & Edit Area */}
          <div className="flex-1 flex flex-col min-h-0">
            <div
              className={`flex-1 rounded-[2rem] border-2 border-dashed flex flex-col items-center justify-center transition-all relative overflow-hidden ${
                isDragging 
                  ? "border-sky-400 bg-sky-50/50" 
                  : "border-slate-200 bg-slate-50/30 hover:border-sky-300 hover:bg-white/50"
              }`}
              onDragOver={handleDragOver}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <AnimatePresence mode="wait">
                {photoUrl ? (
                  <motion.div 
                    key="preview"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.02 }}
                    className="relative w-full h-full flex flex-col bg-white"
                  >
                    {isCropping ? (
                      <div className="flex flex-col w-full h-full">
                        <div className="relative flex-1 bg-slate-900 overflow-hidden">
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

                        <div className="shrink-0 p-3 space-y-3 bg-white border-t border-slate-100">
                          <div className="flex justify-center gap-1.5">
                            {ASPECT_RATIOS.map((ratio) => (
                              <button
                                key={ratio.label}
                                onClick={() => setAspect(ratio.value)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                                  aspect === ratio.value
                                    ? "bg-slate-800 text-white shadow-md"
                                    : "bg-white border border-slate-200 text-slate-500 hover:bg-slate-50"
                                }`}
                              >
                                {ratio.label}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-4 px-4 py-1">
                            <ZoomOut className="w-3.5 h-3.5 text-slate-400" />
                            <input
                              type="range"
                              value={zoom}
                              min={1}
                              max={3}
                              step={0.1}
                              onChange={(e) => setZoom(Number(e.target.value))}
                              onPointerDown={(e) => e.stopPropagation()}
                              className="flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer accent-sky-500"
                            />
                            <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
                          </div>

                          <div className="flex justify-center gap-2">
                            <button onClick={() => setIsCropping(false)} className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                              <X className="w-3 h-3" /> 취소
                            </button>
                            <button onClick={handleCropSave} className="flex items-center gap-1.5 px-6 py-2 rounded-full text-[11px] font-bold bg-sky-500 text-white shadow-lg hover:bg-sky-600 transition-colors">
                              <Check className="w-3 h-3" /> 적용하기
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full h-full p-4 flex flex-col items-center justify-center bg-slate-50/20">
                        <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm group">
                          <img 
                            src={photoUrl} 
                            alt="Preview" 
                            className="max-w-full max-h-full object-contain" 
                          />
                          {/* 이미지 제거 버튼 */}
                          <button 
                            onClick={handleRemove} 
                            className="absolute top-4 right-4 bg-white/90 text-slate-400 p-2 rounded-full hover:bg-rose-50 hover:text-rose-500 transition-all shadow-md opacity-0 group-hover:opacity-100"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                        
                        {/* 하단 편집 도구 */}
                        <div className="absolute bottom-10 flex gap-3">
                           <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setIsCropping(true)} 
                            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-[12px] font-bold bg-slate-800 text-white shadow-xl"
                          >
                            <CropIcon className="w-4 h-4" /> 자르기 편집
                          </motion.button>
                          <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleReset} 
                            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-[12px] font-bold bg-white text-slate-600 border border-slate-200 shadow-md"
                          >
                             <RotateCcw className="w-4 h-4" /> 초기화
                          </motion.button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center"
                  >
                    <div className="mb-4 p-4 bg-white rounded-full text-sky-400 shadow-sm border border-sky-100">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                    <p className="text-slate-500 font-light text-[0.8rem] mb-3 tracking-tight">드래그 또는 클릭하여 업로드</p>
                    <button 
                      onClick={() => fileInputRef.current?.click()} 
                      className="text-[11px] uppercase tracking-widest font-bold py-2 px-6 rounded-full bg-slate-800 text-white shadow-lg hover:bg-sky-600 transition-all"
                    >
                      파일 찾기
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>
          </div>

          {/* Right: Requirements Area */}
          <div className="flex-1 flex flex-col justify-between min-h-0 py-2">
            <div className="overflow-y-auto pr-2 custom-scrollbar space-y-6">
              <motion.div 
                initial={{ opacity: 0, x: 10 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.2 }}
              >
                <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-sky-500 mb-4">Requirements</span>
                
                <div className="space-y-4">
                  {/* Good Photos Guide */}
                  <div className="p-5 bg-emerald-50/40 rounded-[1.5rem] border border-emerald-100/50">
                    <div className="flex items-center gap-1.5 mb-3 text-emerald-600 font-bold text-[11px]">
                      <CheckCircle className="w-4 h-4" /> Good Photos
                    </div>
                    <p className="text-[11px] text-slate-500 mb-4 leading-relaxed font-light">
                      정면을 응시하고, 얼굴이 선명하게 나온 독사진을 권장합니다.
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[good1, good2, good3, good4].map((src, i) => (
                        <div key={i} className="aspect-square bg-white rounded-xl overflow-hidden border border-emerald-100/30 shadow-sm">
                          <img src={src} alt="good" className="w-full h-full object-cover grayscale-[20%] hover:grayscale-0 transition-all" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bad Photos Guide */}
                  <div className="p-5 bg-rose-50/40 rounded-[1.5rem] border border-rose-100/50">
                    <div className="flex items-center gap-1.5 mb-3 text-rose-500 font-bold text-[11px]">
                      <XCircle className="w-4 h-4" /> Bad Photos
                    </div>
                    <p className="text-[11px] text-slate-500 mb-4 leading-relaxed font-light">
                      단체 사진, 선글라스, 마스크 착용 사진은 피해주세요.
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[bad1, bad2, bad3, bad4].map((src, i) => (
                        <div key={i} className="aspect-square bg-white rounded-xl overflow-hidden border border-rose-100/30 shadow-sm">
                          <img src={src} alt="bad" className="w-full h-full object-cover grayscale-[20%]" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Bottom Button [Motion] */}
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              transition={{ delay: 0.4 }}
              className="mt-6 pt-4 shrink-0"
            >
              <Button 
                variant="primary" 
                className={`w-full py-4 rounded-2xl shadow-xl text-[13px] font-bold tracking-widest transition-all
                  ${photoUrl && !isCropping 
                    ? "bg-sky-500 hover:bg-sky-600 hover:scale-[1.02] shadow-sky-200" 
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"}
                `}
                disabled={!photoUrl || isCropping}
                onClick={() => navigate("/AIgenerate/upload/audio")}
              >
                다음 단계로 진행하기
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default PhotoUploadPage;