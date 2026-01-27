import { useState, useRef } from "react";
import { Home, Image as ImageIcon, CheckCircle, XCircle } from "lucide-react";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import ImageDisplay from "@/components/common/ImageDisplay";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/stores/uiStore";

import good1 from "@/assets/imageGuide/image_good_1.png";
import good2 from "@/assets/imageGuide/image_good_2.png";
import good3 from "@/assets/imageGuide/image_good_3.png";
import good4 from "@/assets/imageGuide/image_good_4.png";
import bad1 from "@/assets/imageGuide/image_bad_1.png";
import bad2 from "@/assets/imageGuide/image_bad_2.png";
import bad3 from "@/assets/imageGuide/image_bad_3.png";
import bad4 from "@/assets/imageGuide/image_bad_4.png";

const PhotoUploadPage = () => {
  const { photoUrl, setPhoto, setStepCompleted } = useUIStore();
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      setStepCompleted(0, true);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setPhoto(file);
      setStepCompleted(0, true);
    }
  };
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleRemove = () => {
    setPhoto(null);
    setStepCompleted(0, false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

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
                <div className="relative w-full h-full p-4">
                  <ImageDisplay 
                    src={photoUrl} 
                    alt="Uploaded Preview" 
                    className="w-full h-full shadow-lg object-contain"
                  />
                  <button 
                    onClick={handleRemove}
                    className="absolute top-6 right-6 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 transition-colors"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              ) : (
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
                disabled={!photoUrl}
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