import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Home, Volume2 } from 'lucide-react';
import IconButton from '@/components/common/IconButton';
import { useBackgroundRemoval } from '@/hooks/useBackgroundRemoval';

export default function PrePhotoSelectBg() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null); 
  const {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef,
    processFrame,
    reset: resetBgRemoval,
    isReady,
  } = useBackgroundRemoval();
  const rafIdRef = useRef<number | null>(null);
  
  const [isRunning, setIsRunning] = useState(false);
  const [bgType, setBgType] = useState<'color' | 'image'>('color');
  const [selectedColor, setSelectedColor] = useState('#ffffff');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const colorPalette = [
    { id: 'white', value: '#ffffff' },
    { id: 'pink', value: '#fecaca' },
    { id: 'yellow', value: '#fef9c3' },
    { id: 'mint', value: '#ccfbf1' },
    { id: 'gray', value: '#d1d5db' },
  ];

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setIsRunning(true);
            videoRef.current?.play().catch(console.error);
          };
        }
      } catch (err) {
        console.error("카메라 접근 실패:", err);
      }
    };
    startCamera();
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 배경제거 프레임 처리 루프
  useEffect(() => {
    if (!isRunning || !isReady || !videoRef.current) return;

    let cancelled = false;

    const loop = async () => {
      if (cancelled || !videoRef.current) return;
      if (videoRef.current.readyState >= 2) {
        await processFrame(videoRef.current);
      }
      rafIdRef.current = requestAnimationFrame(loop);
    };

    rafIdRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      resetBgRemoval();
    };
  }, [isRunning, isReady, processFrame, resetBgRemoval]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedImage(reader.result as string);
        setBgType('image');
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#1a1c23] text-white flex flex-col font-spoqa overflow-hidden select-none">
      
      {/* 상단 헤더 */}
      <div className="relative w-full pt-16 px-16 flex justify-between items-start shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold">전은진</span>
          <Volume2 className="w-7 h-7 text-blue-400" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">배경을 선택해 주세요</h1>
        <IconButton onClick={() => navigate('/')}>
          <Home className="w-10 h-10 text-[#3b82f6]" />
        </IconButton>
      </div>

      <main className="flex-1 flex items-center justify-between px-12">
        <button onClick={() => navigate(-1)} className="hover:scale-110 transition-transform">
          <ChevronLeft className="w-32 h-32 text-white/20 stroke-[1px]" />
        </button>

        <div className="flex items-center gap-12">
          {/* 단색 선택 */}
          <div className="flex flex-col gap-5 items-center z-30">
            <span className="text-lg font-bold text-zinc-500">단색</span>
            {colorPalette.map((color) => (
              <button
                key={color.id}
                onClick={() => { setSelectedColor(color.value); setBgType('color'); }}
                className={`w-12 h-12 rounded-full border-4 transition-all ${
                  bgType === 'color' && selectedColor === color.value ? 'border-blue-500 scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>

          {/* 중앙 프리뷰 박스 (850x478) */}
          <div className="relative w-[850px] aspect-[16/9] rounded-3xl overflow-hidden shadow-2xl border border-white/5 bg-black">
            
            <div 
              className="absolute inset-0 z-0 transition-all duration-500"
              style={{ 
                backgroundColor: bgType === 'color' ? selectedColor : 'transparent',
                backgroundImage: bgType === 'image' && uploadedImage ? `url(${uploadedImage})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            />

            <video ref={videoRef} style={{ display: 'none' }} autoPlay playsInline muted />
            <canvas ref={inputCanvasRef} style={{ display: 'none' }} />
            <canvas ref={maskCanvasRef} style={{ display: 'none' }} />

            {/* 인물 레이어 (배경제거 캔버스) */}
            <div className="absolute inset-0 z-10 w-full h-full">
              <canvas
                ref={outputCanvasRef}
                className="w-full h-full object-cover"
              />
            </div>

            {!isRunning && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-900/90">
                <p className="text-zinc-400 font-bold animate-pulse text-xl">🔄 카메라 준비 중...</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5 items-center z-30">
            <span className="text-lg font-bold text-zinc-500">사진</span>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleImageUpload}
            />
            <button 
              onClick={() => fileInputRef.current?.click()} 
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-all ${
                bgType === 'image' && uploadedImage 
                  ? 'border-blue-500 bg-blue-500/20' 
                  : 'border-dashed border-zinc-700 bg-zinc-800'
              }`}
            >
              {bgType === 'image' && uploadedImage ? (
                <div 
                  className="w-full h-full rounded-xl bg-cover bg-center"
                  style={{ backgroundImage: `url(${uploadedImage})` }}
                />
              ) : (
                <div className="w-8 h-8 bg-zinc-500 rounded-md" />
              )}
            </button>
          </div>
        </div>

        <button onClick={() => navigate('/pre-photo/waiting')} className="hover:scale-110 transition-transform">
          <ChevronRight className="w-32 h-32 text-white/20 stroke-[1px]" />
        </button>
      </main>

      <footer className="h-20 shrink-0" />
    </div>
  );
}
