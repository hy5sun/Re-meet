﻿﻿﻿import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

import Button from "@/components/common/Button";
import ImageDisplay from "@/components/common/ImageDisplay";
import { getAvatarVideos } from "@/api/avatarService";
import type { AvatarVideoItem } from "@/types/avatar";

interface AvatarVersionModalProps {
  isOpen: boolean;
  avatarId: string | null;
  avatarName?: string;
  avatarImageUrl?: string;
  onClose: () => void;
  onSelect: (video: AvatarVideoItem) => void;
}

export default function AvatarVersionModal({
  isOpen,
  avatarId,
  avatarName,
  avatarImageUrl,
  onClose,
  onSelect,
}: AvatarVersionModalProps) {
  const [videos, setVideos] = useState<AvatarVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 영상이 아직 생성 중일 때 보여줄 임시 이미지
  const fallbackImage = avatarImageUrl || "/mock/poodle.jpg";

  // 모달이 열릴 때마다 아바타 영상 목록을 조회
  useEffect(() => {
    if (!isOpen || !avatarId) return;
    let cancelled = false;

    const fetchVideos = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await getAvatarVideos(avatarId, 1, 4);
        if (cancelled) return;
        setVideos(data.videos);
      } catch (error) {
        if (!cancelled) {
          setVideos([]);
          setErrorMsg("영상 정보를 불러오지 못했습니다.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVideos();

    return () => {
      cancelled = true;
    };
  }, [isOpen, avatarId]);

  // 항상 4개 슬롯을 보여주기 위해 부족한 경우 빈 슬롯 채움
  const slots = useMemo(() => {
    if (videos.length >= 4) return videos.slice(0, 4);
    return [...videos, ...Array.from({ length: 4 - videos.length })];
  }, [videos]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-130 flex items-center justify-center bg-slate-900/35 px-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-white/70 bg-white/90 p-6 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] backdrop-blur-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-6 top-6 text-zinc-400 transition-colors hover:text-zinc-700"
          aria-label="close avatar version modal"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="mb-6 text-center text-2xl font-black tracking-tight text-sky-600">
          {avatarName ? `${avatarName} 버전 선택` : "아바타 버전 선택"}
        </h2>

        {loading && (
          <p className="text-center text-sm text-zinc-500">버전 목록 로딩 중...</p>
        )}

        {errorMsg && (
          <p className="text-center text-sm text-red-500">{errorMsg}</p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {slots.map((video, idx) => {
            // 데이터가 없는 슬롯은 안내 카드로 표시
            if (!video) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="rounded-xl border border-dashed border-zinc-300 bg-zinc-100/60 p-3 text-center text-xs text-zinc-400"
                >
                  버전 준비 중
                </div>
              );
            }

            // 완료 상태일 때만 영상 재생
            const isReady = video.status === "COMPLETED";

            return (
              <button
                key={video.videoId}
                type="button"
                className="group rounded-xl overflow-hidden border border-zinc-200 bg-white shadow-sm hover:shadow-md transition-all"
                onClick={() => onSelect(video)}
              >
                <div className="relative w-full aspect-video bg-zinc-900">
                  {isReady && video.idlePoseUrl ? (
                    <video
                      src={video.idlePoseUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageDisplay
                      src={fallbackImage}
                      alt="processing avatar"
                      ratio="video"
                      className="w-full h-full filter blur-md"
                    />
                  )}

                  <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 text-[10px] text-white">
                    {isReady ? "완료" : "생성 중"}
                  </div>
                </div>

                <div className="p-2 text-xs text-zinc-600">
                  버전 {idx + 1}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          <Button onClick={onClose} className="px-8 py-3 rounded-full">
            닫기
          </Button>
        </div>
      </div>
    </div>
  );
}

