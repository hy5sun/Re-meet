import React, { useCallback, useState, useMemo, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import PeerAudio from "@/components/common/PeerAudio";
import { 
  Trash2, 
  ArrowRight, 
  Wand2, 
  Sticker, 
  Palette, 
  MousePointer2, 
  RefreshCcw,
  Pencil,
  Undo2,
  CheckCircle2,
  Check
} from "lucide-react";
import { motion } from "framer-motion";
import { usePhotoEditor } from "@/hooks/usePhotoEditor";
import { PhotoEditorCanvas } from "@/components/photoEditor/PhotoEditorCanvas";
import { FilterPanel } from "@/components/photoEditor/FilterPanel";
import { StickerPanel } from "@/components/photoEditor/StickerPanel";
import { DrawingToolbar } from "@/components/photoEditor/DrawingToolbar";
import { uploadFinalImage } from "@/api/roomService";
import { getRoomSession } from "@/api/sessionService";
import Button from "@/components/common/Button";

export const PhotoDecoratePage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // --- Store 연결 ---
  const { user } = useAuthStore();
  const { roomInfo, myUserId: storeMyUserId, updateParticipant } = useRoomStore();
  const { roomCode, currentStage, nextStage } = useSessionStore();
  const { enhancedImageUrl, latestCutUrl } = usePhotoBoothStore();
  const { myUserId: webrtcMyUserId, signalingService, sendToAll } = useWebRTCStore();

  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;
  
  const isMyReady = useMemo(() => {
    return roomInfo?.participants.find(p => p.id === myUserId)?.ready || false;
  }, [roomInfo, myUserId]);

  const isAllReady = useMemo(() => {
    return roomInfo?.participants.length ? roomInfo.participants.every(p => p.ready) : false;
  }, [roomInfo]);

  const isHost = useMemo(() => {
    if (!roomInfo || !myUserId) return true; 
    return roomInfo.hostId === myUserId;
  }, [roomInfo, myUserId]);
  
  const imageUrl = useMemo(() => {
    return location.state?.imageUrl || enhancedImageUrl || latestCutUrl || null;
  }, [location.state, enhancedImageUrl, latestCutUrl]);

  const [isUploading, setIsUploading] = useState(false);
  const [isUploadComplete, setIsUploadComplete] = useState(false);
  const [imgError] = useState(false);

  const isUploadCompleteRef = useRef(false);

  // 데이터가 없을 경우 홈으로 이동 (보안 및 에러 방지)
  useEffect(() => {
    if (!imageUrl || !roomCode) {
      alert("필요한 데이터가 없어 홈으로 이동합니다.");
      const timer = setTimeout(() => navigate("/"), 100);
      return () => clearTimeout(timer);
    }
  }, [imageUrl, roomCode, navigate]);

  // 페이지 진입 시 준비 상태 초기화 및 리스너 등록
  useEffect(() => {
    if (!signalingService || !myUserId) return;

    // 1. 진입 시 내 상태 Unready로 초기화
    signalingService.sendReady(false);
    updateParticipant(myUserId, { ready: false });

    // 2. 다른 참가자의 Ready 상태 변화 감지 리스너
    const handleReadyUpdate = (data: { userId: string; ready: boolean }) => {
      updateParticipant(data.userId, { ready: data.ready });
    };

    signalingService.onReady(handleReadyUpdate);
    
    return () => {
      if (signalingService.offReady) {
        signalingService.offReady(handleReadyUpdate);
      } else {
        // 만약 signalingService에 offReady가 없다면 직접 소켓에서 제거
        signalingService.socket?.off("ready", handleReadyUpdate);
      }
    };
  }, [signalingService, myUserId, updateParticipant]);

  // --- 포토 에디터 설정 ---
  const { 
    canvas, initCanvas, backgroundImage, isDrawingMode, 
    drawingOptions, toggleDrawingMode, updateDrawingOptions, 
    applyFilterToImage, currentFilter, exportImage, clearObjects, undo 
  } = usePhotoEditor(imageUrl || "");

  // 공통 업로드 로직 (자동 저장 시에도 사용)
  const performUpload = async () => {
    if (!roomCode) return false;
    try {
      setIsUploading(true);
      const dataUrl = exportImage(); 
      if (!dataUrl) throw new Error("이미지 생성 실패");
      
      const res = await fetch(dataUrl);
      let blob = await res.blob();
      blob = new Blob([blob], { type: "image/png" });
      
      await uploadFinalImage(roomCode, blob);
      
      setIsUploadComplete(true);
      isUploadCompleteRef.current = true;
      if (canvas) canvas.selection = false;
      return true;
    } catch (error) {
      console.error("Upload Error:", error);
      return false;
    } finally {
      setIsUploading(false);
    }
  };

  // 업로드 중일 때 버튼 텍스트 변경 로직 추가
  const nextButtonText = useMemo(() => {
    if (isUploading) return "저장 중...";
    return <><ArrowRight className="ml-2 w-4 h-4" /> 다음 단계</>;
  }, [isUploading]);
  
  // --- 단계 이동 로직 (호스트용) ---
  const handleGoToResult = async () => {
    if (!isHost) { alert("방장만 진행 가능합니다."); return; }

    if (!isAllReady) {
      alert("모든 참가자가 꾸미기를 완료(준비)해야 다음으로 넘어갈 수 있습니다.");
      return;
    }

    // 업로드 시작 전 로딩 상태 확인 (중복 실행 방지)
    if (isUploading) return;

    // 호스트 본인이 저장을 안 했다면 저장 시도
    if (!isUploadCompleteRef.current) {
      const success = await performUpload();
      if (!success) {
        if (!window.confirm("사진을 저장하지 않아 기본 사진이 저장됩니다. 그래도 다음으로 이동할까요?")) return;
      }
    }

    // 세션 동기화 및 이동
    if (roomCode) {
      const session = await getRoomSession(roomCode);
      if (session) {
        const prevRoomInfo = useRoomStore.getState().roomInfo;
        if (prevRoomInfo) {
          const mergedParticipants = prevRoomInfo.participants.map(p => {
            const match = session.participants?.find(sp => sp.nickname === p.nickname || sp.userId === p.id);
            if (match) {
              const merged = { ...p, id: match.userId, isHost: match.host };
              Object.keys(p).forEach(key => {
                if (key !== 'id' && key !== 'isHost' && match[key] !== undefined) {
                  merged[key] = match[key];
                }
              });
              return merged;
            }
            return p;
          });
          useRoomStore.getState().setRoomInfo({ ...prevRoomInfo, participants: mergedParticipants });
        }
      }
    }

    sendToAll("stage-change", { stage: "result" });
    nextStage();
    navigate("/after-photo/download");
  };

  // 소켓을 통한 단계 이동 수신 (참여자용)
  useEffect(() => {
    if (!signalingService?.socket) return;

    const handleStageChange = async (data: any) => {
      const payload = data?.payload ?? data;
      if (payload?.stage === "result" && currentStage !== "result") { 
        // 저장이 안 되어 있다면 현재 캔버스 상태(원본 혹은 꾸미던 중)로 자동 저장
        if (!isUploadCompleteRef.current) {
          console.log("다음 단계 이동: 자동 저장을 시작합니다...");
          await performUpload();
        }
        useSessionStore.getState().setStage("result"); 
        navigate("/after-photo/download");
      }
    };

    signalingService.socket.on("stage-change", handleStageChange);
    return () => { signalingService.socket?.off("stage-change", handleStageChange); };
  }, [signalingService, currentStage, navigate, exportImage, roomCode]);


  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => initCanvas(canvas), [initCanvas]);
  const handleClear = () => { if (window.confirm("모든 편집 내용을 초기화하시겠습니까?")) clearObjects(); };

  // 준비 상태 토글 핸들러 (저장 버튼 대체)
  const handleToggleReady = useCallback(() => {
    if (!signalingService || !myUserId) return;
    const nextState = !isMyReady;
    
    // 1. 서버 전송
    signalingService.sendReady(nextState);
    
    // 2. 로컬 즉시 반영 (버튼 반응 속도 향상)
    updateParticipant(myUserId, { ready: nextState });
  }, [signalingService, myUserId, isMyReady, updateParticipant]);

  const handleSelectMode = () => { if (isDrawingMode) toggleDrawingMode(); };

  // 데이터 로딩 중 화면 처리
  if (!imageUrl || !roomCode) {
    return (
      <div className="w-full h-screen bg-[#f0f9ff] flex flex-col items-center justify-center gap-4 text-slate-500">
        <div className="w-10 h-10 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
        <p>사진 데이터를 확인하고 있습니다...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-[#f0f9ff] text-slate-900 overflow-hidden font-sans flex">
      <PeerAudio />
      <div className="fixed inset-0 z-0 opacity-[0.03] mix-blend-multiply pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />
      <motion.div animate={{ filter: ["saturate(0.9)", "saturate(1.2)", "saturate(0.9)"] }} transition={{ duration: 10, repeat: Infinity }} className="fixed inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/30 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/30 blur-[100px]" />
      </motion.div>

      <main className="relative z-10 flex-1 h-full flex flex-col p-4 md:p-6 gap-4 bg-slate-50/30 backdrop-blur-sm min-w-0">
        <div className="flex-1 flex items-center justify-center min-h-0">
           <div className="relative aspect-[4/3] max-w-full max-h-full mx-auto rounded-[2rem] border-2 border-dashed border-sky-200/50 bg-white/40 shadow-inner overflow-hidden flex items-center justify-center">
              {imgError ? <div className="text-rose-400 font-medium">이미지 로딩 실패</div> : <PhotoEditorCanvas onCanvasReady={handleCanvasReady} />}
             <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold text-sky-500 shadow-md border border-white/50 z-20 pointer-events-none">✨ DECORATING MODE</div>
           </div>
        </div>

        <div className={`h-40 bg-white/60 backdrop-blur-xl rounded-2xl border border-white/60 shadow-lg p-3 flex flex-col gap-2 shrink-0 transition-opacity ${isMyReady ? "opacity-50 pointer-events-none" : "opacity-100"}`}>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-700 px-1"><RefreshCcw size={16} className="text-indigo-500"/><span>필터 효과 {isMyReady && "(편집 불가)"}</span></div>
            <div className="flex-1 w-full overflow-x-auto custom-scrollbar">
               <div className="flex flex-row items-center h-full gap-3 px-1 min-w-max">
                 <FilterPanel canvas={canvas} backgroundImage={backgroundImage} applyFilterToImage={applyFilterToImage} currentFilter={currentFilter} />
               </div>
            </div>
        </div>
      </main>

      <aside className="relative z-20 w-[420px] h-full bg-white/60 backdrop-blur-xl border-l border-white/60 shadow-2xl flex flex-col">
        {isMyReady && (
          <div className="absolute inset-0 z-[100] bg-white/40 backdrop-blur-[4px] flex flex-col items-center justify-center p-8 text-center pointer-events-none">
            <div className="bg-white/95 p-8 rounded-[2rem] shadow-2xl border border-emerald-100 flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300 pointer-events-auto">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                <CheckCircle2 size={40} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-800">꾸미기 준비 완료!</p>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  친구가 꾸미기를 마칠 때까지 잠시 기다려주세요.<br/>
                  수정하고 싶으시다면 <span className="text-emerald-600 font-bold">'수정하기'</span> 버튼을 눌러주세요.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="p-6 border-b border-white/50 flex flex-col gap-4 shrink-0 bg-white/40">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Palette className="text-sky-500" size={20} /> 꾸미기 도구</h1>
                {!isUploadComplete && !isMyReady && (
                  <button onClick={handleClear} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-500 bg-rose-50 rounded-full transition-colors hover:bg-rose-100">
                    <Trash2 size={14} /> 초기화
                  </button>
                )}
            </div>
            <div className="grid grid-cols-2 gap-3">
                <Button 
                    onClick={handleToggleReady} 
                    className={`h-12 rounded-xl text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 relative z-[110]
                      ${isMyReady ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-200" : "bg-sky-500 hover:bg-sky-600 text-white shadow-sky-200"}`}
                >
                    {isMyReady ? (
                        <><CheckCircle2 size={18} /> 수정하기</>
                    ) : (
                        <><Check size={18} /> 준비 완료</>
                    )}
                </Button>

                {isHost && (
                  <Button 
                    onClick={handleGoToResult} 
                    disabled={!isAllReady || isUploading}
                    className={`h-12 rounded-xl font-bold shadow-md transition-all text-sm flex items-center justify-center relative z-[110]
                        ${!isAllReady 
                          ? "bg-slate-300 text-slate-500 cursor-not-allowed" 
                          : "bg-indigo-500 hover:bg-indigo-600 text-white shadow-indigo-200"
                        }`}
                  >
                    {nextButtonText}
                  </Button>
                )}
            </div>
            {isHost && !isAllReady && (
                <p className="text-xs text-center text-slate-500 font-medium">모든 참가자가 꾸미기를 완료해야 넘어갈 수 있습니다.</p>
            )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 shrink-0 text-[11px] text-slate-400">
            <p className="flex items-center gap-2">
               {isDrawingMode 
                 ? <span className="text-orange-500 font-bold flex items-center gap-1"><Pencil size={12}/> 그림 그리는 중...</span> 
                 : <span className="text-sky-500 font-bold flex items-center gap-1"><MousePointer2 size={12}/> 선택 모드: 스티커를 이동/수정하세요.</span>
               }
            </p>
        </div>

        <div className="flex-1 flex flex-col p-2 gap-4 min-h-0 overflow-visible">
            {/* [1] 펜 그리기 영역 */}
            <div className="flex-1 flex flex-col min-h-0 bg-white rounded-2xl border border-white/60 shadow-sm overflow-visible relative z-30 text-slate-900">
                <div className="flex items-center justify-between p-3 pb-2 bg-white border-b border-white/40 shrink-0 text-slate-900">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700"><Wand2 size={16} className="text-orange-500"/><span>펜 그리기</span></div>
                    <div className="flex gap-1.5 text-slate-900">
                        <button onClick={handleSelectMode} className={`p-1.5 rounded-lg transition-all border ${!isDrawingMode ? "bg-sky-100 border-sky-300 text-sky-600 shadow-sm" : "bg-white border-transparent text-slate-400 hover:bg-slate-100"}`}><MousePointer2 size={14} /></button>
                        <button onClick={toggleDrawingMode} className={`p-1.5 rounded-lg transition-all border ${isDrawingMode ? "bg-orange-100 border-orange-300 text-orange-600 shadow-sm" : "bg-white border-transparent text-slate-400 hover:bg-slate-100"}`}><Pencil size={14} /></button>
                        <div className="w-px h-6 bg-slate-300 mx-1 self-center opacity-50 text-slate-900"></div>
                        <button onClick={undo} className="p-1.5 bg-white text-slate-400 rounded-lg shadow-sm border border-slate-200 hover:bg-slate-50 transition-all"><Undo2 size={14} /></button>
                    </div>
                </div>
                <div className="flex-1 overflow-visible p-3 
                    [&_h2]:!hidden [&_h3]:!hidden 
                    [&_.flex.justify-between]:!hidden
                    [&_*]:!m-0 [&_*]:!pt-0
                    [&_div.grid]:!grid-cols-5 
                    [&_div.grid]:!gap-2
                    [&_button]:!w-full [&_button]:!aspect-square
                    [&_div.grid>div:first-child]:!relative
                    [&_input[type='color']]:!absolute [&_input[type='color']]:!inset-0 [&_input[type='color']]:!opacity-0 [&_input[type='color']]:!cursor-pointer
                    relative z-40 text-slate-900
                ">
                    <DrawingToolbar
                        isDrawingMode={isDrawingMode}
                        onToggleDrawing={toggleDrawingMode}
                        drawingOptions={drawingOptions}
                        onDrawingOptionsChange={updateDrawingOptions}
                        onUndo={undo}
                    />
                </div>
            </div>

            {/* [2] 스티커 영역 */}
            <div className="flex-1 flex flex-col min-h-0 bg-white rounded-2xl border border-white/60 shadow-sm overflow-hidden relative z-20 text-slate-900">
                <div className="flex items-center gap-2 p-3 pb-2 text-sm font-bold text-slate-700 bg-white border-b border-white/40 shrink-0 text-slate-900"><Sticker size={16} className="text-pink-500"/><span>스티커 추가</span></div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 [&_h3]:hidden [&_h2]:hidden text-slate-900">
                    <StickerPanel canvas={canvas} />
                </div>
            </div>
        </div>
      </aside>
    </div>
  );
};