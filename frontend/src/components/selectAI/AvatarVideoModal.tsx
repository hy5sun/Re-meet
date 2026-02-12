/**
 * AvatarVideoModal - 아바타의 영상(포즈) 목록을 보여주고 선택하는 모달
 *
 * [왜 이 컴포넌트가 필요한가]
 * 기존에는 아바타를 선택하면 방 생성 시 무조건 새 AI 영상을 생성했음.
 * 영상 생성에 시간이 오래 걸리므로, 이미 만들어진 영상을 재사용할 수 있게 변경.
 * 이 모달에서 사용자가:
 * 1. 기존에 만들어진 영상 목록을 보고 하나를 선택하거나
 * 2. "포즈 추가하기"를 눌러 새 영상을 생성할 수 있음
 *
 * [사용하는 API]
 * - GET /avatars/{avatarId}/videos  → 영상 목록 조회 (기존 API)
 * - POST /avatars/{avatarId}/videos → 새 영상 생성 요청 (기존 API)
 * - GET /videos/{videoId}/status    → 생성 중인 영상 상태 폴링 (기존 API)
 *
 * [흐름]
 * prePhoto_1에서 아바타 카드 클릭 → 이 모달 열림 → 영상 선택 → "선택하기" 클릭
 * → 부모 컴포넌트에 (avatar, videoId) 전달 → 모달 닫힘
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { X, Plus, Check, Loader2, Trash2 } from "lucide-react";
import Button from "@/components/common/Button";
import {
  getAvatarVideos,
  generateAvatarVideo,
  getAvatarVideoStatus,
  deleteAvatarVideo,
} from "@/api/avatarService";
import type { AvatarVideoItem, AvatarSummary } from "@/types/avatar";

interface AvatarVideoModalProps {
  isOpen: boolean;
  avatar: AvatarSummary;            // 클릭한 아바타 정보
  onClose: () => void;              // 모달 닫기
  onSelect: (avatar: AvatarSummary, videoId: string) => void; // 영상 선택 완료 콜백
}

export default function AvatarVideoModal({
  isOpen,
  avatar,
  onClose,
  onSelect,
}: AvatarVideoModalProps) {
  // 영상 목록 상태
  const [videos, setVideos] = useState<AvatarVideoItem[]>([]);
  const [loading, setLoading] = useState(false);          // 목록 로딩 중
  const [generating, setGenerating] = useState(false);    // "포즈 추가하기" 요청 중
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null); // 사용자가 선택한 영상
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // [추가] 영상 삭제 핸들러 (API 연결 전, UI 상태만 변경)
  const handleDeleteVideo = async (e: React.MouseEvent, targetVideoId: string) => {
    e.stopPropagation(); // 부모의 선택(Select) 이벤트가 발생하지 않도록 막음
    
    if (window.confirm("정말 이 영상을 삭제하시겠습니까?")) {
      try {
        // 1. API 호출 (비동기 대기)
        await deleteAvatarVideo(targetVideoId);

        // 2. 선택된 영상이 삭제되는 경우 선택 해제
        if (selectedVideoId === targetVideoId) {
          setSelectedVideoId(null);
        }
        
        // 3. 목록에서 제거 (UI 업데이트)
        setVideos((prev) => prev.filter((v) => v.videoId !== targetVideoId));
        alert("삭제가 완료되었습니다")
      } catch (error) {
        console.error("영상 삭제 실패:", error);
        alert("영상을 삭제하지 못했습니다. 잠시 후 다시 시도해주세요.");
      }
    }
  };
  
  // PROCESSING 상태 영상들의 폴링 타이머를 관리하는 ref
  // Map<videoId, setInterval ID> 형태로 저장
  // ref를 사용하는 이유: 타이머 ID는 리렌더링과 무관하게 유지되어야 하므로
  const pollingTimers = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  /**
   * 영상 목록 조회
   * useCallback으로 감싸는 이유: useEffect 의존성 배열에 넣기 위함
   * avatar.avatarId가 바뀔 때만 함수가 재생성됨
   */
  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 최대 20개까지 조회 (FAILED 상태는 백엔드에서 제외됨)
      const data = await getAvatarVideos(avatar.avatarId, 1, 20);
      setVideos(data.videos);
    } catch {
      setErrorMsg("영상 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [avatar.avatarId]);

  /**
   * 모달이 열릴 때 영상 목록을 새로 조회하고, 이전 선택을 초기화
   * 모달이 닫힐 때(언마운트) 모든 폴링 타이머를 정리
   */
  useEffect(() => {
    if (isOpen) {
      fetchVideos();
      setSelectedVideoId(null);
    }
    return () => {
      // cleanup: 모달 닫힐 때 모든 폴링 타이머 제거 (메모리 누수 방지)
      pollingTimers.current.forEach((timer) => clearInterval(timer));
      pollingTimers.current.clear();
    };
  }, [isOpen, fetchVideos]);

  /**
   * PROCESSING 상태인 영상들을 5초마다 폴링하여 상태 변화 감지
   *
   * 왜 폴링을 쓰는가:
   * - 영상 생성은 백엔드 → FastAPI → Veo3 비동기 파이프라인을 거침
   * - 완료까지 수십 초~수 분 소요되므로, 프론트에서 주기적으로 상태를 확인
   * - COMPLETED 또는 FAILED로 변하면 폴링 중단하고 목록 상태 업데이트
   *
   * 왜 videos가 변할 때마다 실행하는가:
   * - "포즈 추가하기"로 새 PROCESSING 영상이 추가되면 폴링 시작해야 함
   * - 영상이 COMPLETED로 변하면 해당 타이머를 정리해야 함
   */
  useEffect(() => {
    const processingVideos = videos.filter((v) => v.status === "PROCESSING");

    // 이미 COMPLETED/FAILED로 변한 영상의 폴링 타이머 정리
    pollingTimers.current.forEach((timer, videoId) => {
      if (!processingVideos.some((v) => v.videoId === videoId)) {
        clearInterval(timer);
        pollingTimers.current.delete(videoId);
      }
    });

    // 새로운 PROCESSING 영상에 대해 폴링 시작
    processingVideos.forEach((video) => {
      // 이미 폴링 중이면 중복 생성하지 않음
      if (pollingTimers.current.has(video.videoId)) return;

      const timer = setInterval(async () => {
        try {
          const status = await getAvatarVideoStatus(video.videoId);
          // 아직 PROCESSING이면 다음 폴링까지 대기
          if (status.status !== "PROCESSING") {
            // COMPLETED 또는 FAILED → 폴링 중단
            clearInterval(timer);
            pollingTimers.current.delete(video.videoId);
            // 해당 영상의 상태와 URL을 업데이트
            setVideos((prev) =>
              prev.map((v) =>
                v.videoId === video.videoId
                  ? { ...v, status: status.status, idlePoseUrl: status.idlePoseUrl, actionPoseUrl: status.actionPoseUrl }
                  : v
              )
            );
          }
        } catch {
          // 네트워크 에러 등은 무시하고 다음 폴링에서 재시도
        }
      }, 5000); // 5초 간격

      pollingTimers.current.set(video.videoId, timer);
    });
  }, [videos]);

  /**
   * "포즈 추가하기" 버튼 클릭 핸들러
   * POST /avatars/{avatarId}/videos 를 호출하여 새 영상 생성을 요청
   * 백엔드는 즉시 videoId + PROCESSING 상태를 반환하고,
   * 실제 영상 생성은 FastAPI에서 비동기로 진행됨
   * 반환된 videoId를 목록 맨 앞에 추가하면, 위의 폴링 useEffect가 자동으로 상태 추적 시작
   */
  const handleGenerateVideo = async () => {
    setGenerating(true);
    setErrorMsg(null);
    try {
      const result = await generateAvatarVideo(avatar.avatarId);
      // 새로 생성된 영상을 목록 맨 앞에 추가 (PROCESSING 상태)
      const newVideo: AvatarVideoItem = {
        videoId: result.videoId,
        status: "PROCESSING",
        idlePoseUrl: null,
        actionPoseUrl: null,
      };
      setVideos((prev) => [newVideo, ...prev]);
    } catch {
      setErrorMsg("영상 생성 요청에 실패했습니다.");
    } finally {
      setGenerating(false);
    }
  };

  /**
   * "선택하기" 버튼 클릭 핸들러
   * 선택된 videoId와 아바타 정보를 부모 컴포넌트(prePhoto_1)에 전달
   * 부모에서는 이 videoId를 createRoom() 호출 시 함께 보냄
   */
  const handleSelect = () => {
    if (selectedVideoId) {
      onSelect(avatar, selectedVideoId);
    }
  };

  // COMPLETED 영상만 선택 가능, PROCESSING 영상은 로딩 표시만
  const completedVideos = videos.filter((v) => v.status === "COMPLETED");
  const processingVideos = videos.filter((v) => v.status === "PROCESSING");

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-100 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white/90 backdrop-blur-3xl rounded-4xl p-6 w-full max-w-2xl shadow-2xl relative border border-white/70 max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()} // 모달 내부 클릭 시 닫히지 않도록
      >
        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          <X className="w-7 h-7" />
        </button>

        {/* 헤더: 아바타 이름 + 안내 문구 */}
        <div className="text-center mb-6">
          <h2 className="text-[#3b82f6] text-2xl font-black tracking-tight">
            {avatar.name}
          </h2>
          <p className="text-sm text-zinc-500 mt-1">생성 중이어도 선택하여 다음 단계로 넘어가세요.</p>
        </div>

        {/* 영상 목록 (스크롤 가능) */}
        <div className="flex-1 overflow-y-auto mb-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#3b82f6] animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 px-4 py-4">
              {/* 포즈 추가하기 카드 - 항상 첫 번째에 표시 */}
              <button
                onClick={handleGenerateVideo}
                disabled={generating}
                className="aspect-[3/4] rounded-2xl border-2 border-dashed border-zinc-300 flex flex-col items-center justify-center gap-2 hover:bg-zinc-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? (
                  <Loader2 className="w-8 h-8 text-zinc-400 animate-spin" />
                ) : (
                  <Plus className="w-8 h-8 text-zinc-400" />
                )}
                <span className="text-sm font-medium text-zinc-400">
                  {generating ? "요청 중..." : "포즈 추가하기"}
                </span>
              </button>

              {/* PROCESSING 영상 - 삭제 버튼 추가됨 */}
              {processingVideos.map((video) => {
                const isSelected = selectedVideoId === video.videoId;
                return (
                  <div
                    key={video.videoId}
                    onClick={() => setSelectedVideoId(video.videoId)}
                    className={`aspect-[3/4] rounded-2xl bg-zinc-100 border-2 flex flex-col items-center justify-center gap-2 transition-all relative cursor-pointer ${
                      isSelected
                        ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/30 scale-[1.02]"
                        : "border-zinc-200 hover:border-zinc-300"
                    }`}
                  >
                    <Loader2 className="w-8 h-8 text-[#3b82f6] animate-spin" />
                    <span className="text-sm font-medium text-zinc-500">
                      생성 중...
                    </span>
                    
                    {/* 선택 체크 표시 (삭제 버튼과 겹치지 않게 좌측 상단으로 이동) */}
                    {isSelected && (
                      <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-[#3b82f6] flex items-center justify-center shadow-md">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}

                    {/* 생성 중인 영상 삭제 버튼 */}
                    <button
                      onClick={(e) => handleDeleteVideo(e, video.videoId)}
                      className="absolute top-2 right-2 p-2 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100 transition-colors shadow-md z-20"
                      title="생성 취소 및 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              {/* COMPLETED 영상 - 클릭하여 선택 가능 */}
              {completedVideos.map((video) => {
                const isSelected = selectedVideoId === video.videoId;
                return (
                  <div
                    key={video.videoId}
                    onClick={() => setSelectedVideoId(video.videoId)}
                    className={`aspect-[3/4] rounded-2xl overflow-hidden border-2 transition-all relative group cursor-pointer ${
                      isSelected
                        ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/30 scale-[1.02]"
                        : "border-zinc-200 hover:border-zinc-300"
                    }`}
                  >
                    {/* idlePoseUrl이 있으면 영상 미리보기, 없으면 플레이스홀더 */}
                    {video.idlePoseUrl ? (
                      <video
                        src={video.idlePoseUrl}
                        className="w-full h-full object-cover"
                        muted
                        loop
                        autoPlay
                        playsInline
                      />
                    ) : (
                      <div className="w-full h-full bg-zinc-200 flex items-center justify-center">
                        <span className="text-sm text-zinc-400">미리보기 없음</span>
                      </div>
                    )}
                    {/* [수정] 선택된 영상에 체크 표시 (우측 상단 -> 좌측 상단으로 이동) */}
                    {isSelected && (
                      <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-[#3b82f6] flex items-center justify-center z-10 shadow-md">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}

                    {/* [추가] 삭제 버튼 (우측 상단) 
                        - 꾸미기 페이지 초기화 버튼 스타일(Rose 컬러) 적용
                        - group-hover:opacity-100 등을 사용하면 마우스 올렸을 때만 보이게 할 수도 있음
                    */}
                    <button
                      onClick={(e) => handleDeleteVideo(e, video.videoId)}
                      className="absolute top-2 right-2 p-2 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100 transition-colors shadow-md z-20"
                      title="삭제하기"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <p className="text-sm text-red-400 text-center mt-4">{errorMsg}</p>
          )}

          {/* 영상이 하나도 없을 때 안내 메시지 */}
          {!loading && completedVideos.length === 0 && processingVideos.length === 0 && (
            <p className="text-sm text-zinc-400 text-center mt-4">
              아직 생성된 포즈가 없습니다. 포즈를 추가해주세요.
            </p>
          )}
        </div>

        {/* 하단 버튼: 닫기 + 선택하기 */}
        <div className="flex gap-4 justify-center">
          <Button
            variant="secondary"
            className="rounded-full px-10 py-3 bg-white border-zinc-200 font-bold text-base"
            onClick={onClose}
          >
            닫기
          </Button>
          <Button
            variant="primary"
            className={`rounded-full px-10 py-3 font-bold text-base transition-all ${
              selectedVideoId
                ? "bg-[#3b82f6] hover:bg-blue-500"
                : "bg-zinc-400 opacity-50"
            }`}
            disabled={!selectedVideoId}
            onClick={handleSelect}
          >
            선택하기
          </Button>
        </div>
      </div>
    </div>
  );
}
