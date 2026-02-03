import { useEffect, useState } from "react";
import { Download, Play, X } from "lucide-react"; // 다운로드, 재생, 닫기 아이콘
import LandingHeader from "@/components/common/LandingHeader";
import { fetchMyAlbum } from "@/api/albumService"; // 앨범 목록 조회 API

// 앨범 항목 타입 정의 (백엔드 ShootResultResponse와 동일 구조)
type AlbumItem = {
  resultId: string;        // 촬영 결과 고유 ID
  roomId: string;          // 촬영이 진행된 방 ID
  finalImageUrl: string | null;  // 최종 합성 사진 URL (없으면 null)
  timelapseUrl: string | null;   // 타임랩스 영상 URL (없으면 null)
  createdAt: string;       // 촬영 일시
};

export default function AlbumPage() {
  // 앨범 사진 목록
  const [photos, setPhotos] = useState<AlbumItem[]>([]);
  // 로딩 상태
  const [isLoading, setIsLoading] = useState(true);
  // 에러 메시지
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // 타임랩스 모달에 표시할 URL (null이면 모달 닫힘)
  const [timelapseUrl, setTimelapseUrl] = useState<string | null>(null);

  // 컴포넌트 마운트 시 앨범 데이터 로드
  useEffect(() => {
    // 언마운트 후 상태 업데이트 방지용 플래그
    let isMounted = true;

    const loadAlbum = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        // GET /api/v1/me/album?page=1&size=10 호출
        const response = await fetchMyAlbum({ page: 1, size: 10 });
        if (!isMounted) return;
        // 응답 데이터가 배열이 아닐 경우 빈 배열로 처리
        const items = Array.isArray(response?.data) ? response.data : [];
        setPhotos(items);
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage("Failed to load album.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAlbum();
    // 클린업: 언마운트 시 플래그 해제
    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * 사진 다운로드 핸들러
   * 서버가 Content-Disposition: inline으로 응답하므로
   * fetch → blob → 임시 <a> 태그로 다운로드 트리거
   * 실패 시 새 탭에서 열기
   */
  const handleDownload = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      // blob URL 생성
      const blobUrl = URL.createObjectURL(blob);
      // 임시 링크 태그 생성 후 클릭으로 다운로드
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      // 정리
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      // 다운로드 실패 시 새 탭에서 열기
      window.open(url, "_blank");
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-slate-900">
      <LandingHeader />

      <main className="mx-auto w-full max-w-6xl px-6 pb-14 pt-28 md:px-12 md:pt-32 lg:px-16">
        {/* 페이지 제목 */}
        <header className="mb-7">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Album</h1>
          <p className="mt-2 text-sm text-slate-500 md:text-base">
            Your latest results are listed below.
          </p>
        </header>

        {/* 상태별 분기 렌더링: 로딩 → 에러 → 빈 목록 → 앨범 그리드 */}
        {isLoading ? (
          <div className="rounded-2xl border border-white/80 bg-white/70 px-4 py-6 text-center text-sm text-slate-500 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur-md">
            Loading album...
          </div>
        ) : errorMessage ? (
          <div className="rounded-2xl border border-white/80 bg-white/70 px-4 py-6 text-center text-sm text-rose-500 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur-md">
            {errorMessage}
          </div>
        ) : photos.length === 0 ? (
          <div className="rounded-2xl border border-white/80 bg-white/70 px-4 py-6 text-center text-sm text-slate-500 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur-md">
            No album items yet.
          </div>
        ) : (
          /* 앨범 그리드: 반응형 1~3열 */
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {photos.map((photo) => (
              <article
                key={photo.resultId}
                className="overflow-hidden rounded-2xl border border-white/80 bg-white/70 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur-md"
              >
                {/* 사진 영역 (4:3 비율) */}
                <div className="relative w-full" style={{ aspectRatio: "4 / 3" }}>
                  {photo.finalImageUrl ? (
                    <img
                      src={photo.finalImageUrl}
                      alt={`Album result ${photo.resultId}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
                      No image
                    </div>
                  )}
                </div>

                {/* 카드 하단: 촬영 일시 + 액션 버튼 */}
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm font-medium text-slate-600">
                    Taken at {photo.createdAt}
                  </span>
                  <div className="flex gap-2">
                    {/* 사진 다운로드 버튼 (finalImageUrl이 있을 때만 표시) */}
                    {photo.finalImageUrl && (
                      <button
                        onClick={() =>
                          handleDownload(
                            photo.finalImageUrl!,
                            `photo-${photo.resultId}.jpg`,
                          )
                        }
                        className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                        title="Download photo"
                      >
                        <Download size={18} />
                      </button>
                    )}
                    {/* 타임랩스 보기 버튼 (timelapseUrl이 있을 때만 표시) */}
                    {photo.timelapseUrl && (
                      <button
                        onClick={() => setTimelapseUrl(photo.timelapseUrl)}
                        className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                        title="Watch timelapse"
                      >
                        <Play size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* 타임랩스 모달: timelapseUrl이 설정되면 표시 */}
      {timelapseUrl && (
        // 오버레이 배경 (클릭 시 모달 닫기)
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setTimelapseUrl(null)}
        >
          {/* 모달 본체 (클릭 이벤트 전파 차단으로 배경 클릭과 분리) */}
          <div
            className="relative w-full max-w-3xl rounded-2xl border border-white/70 bg-white/90 p-4 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] backdrop-blur-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 닫기 버튼 */}
            <button
              onClick={() => setTimelapseUrl(null)}
              className="absolute right-3 top-3 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <X size={20} />
            </button>
            {/* 비디오 플레이어: 자동 재생 + 컨트롤 표시 */}
            <video
              src={timelapseUrl}
              controls
              autoPlay
              className="w-full rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
