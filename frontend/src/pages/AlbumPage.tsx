import { useMemo } from "react";
import LandingHeader from "@/components/common/LandingHeader";

type AlbumItem = {
  id: string;
  imageUrl: string;
  takenAt: string;
};

export default function AlbumPage() {
  const photos = useMemo<AlbumItem[]>(
    () => [
      { id: "1", imageUrl: "/image.jpg", takenAt: "2026-02-01 13:24" },
      { id: "2", imageUrl: "/image2.png", takenAt: "2026-01-30 19:03" },
      { id: "3", imageUrl: "/image.jpg", takenAt: "2026-01-28 10:15" },
      { id: "4", imageUrl: "/image2.png", takenAt: "2026-01-26 21:40" },
      { id: "5", imageUrl: "/image.jpg", takenAt: "2026-01-24 15:52" },
      { id: "6", imageUrl: "/image2.png", takenAt: "2026-01-21 09:47" },
      { id: "7", imageUrl: "/image.jpg", takenAt: "2026-01-18 23:12" },
      { id: "8", imageUrl: "/image2.png", takenAt: "2026-01-14 17:31" },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-slate-900">
      <LandingHeader />

      <main className="mx-auto w-full max-w-6xl px-6 pb-14 pt-28 md:px-12 md:pt-32 lg:px-16">
        <header className="mb-7">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">앨범</h1>
          <p className="mt-2 text-sm text-slate-500 md:text-base">
            지금은 프론트 목업 데이터로만 표시됩니다.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((photo) => (
            <article
              key={photo.id}
              className="overflow-hidden rounded-2xl border border-white/80 bg-white/70 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur-md"
            >
              <div className="relative w-full" style={{ aspectRatio: "4 / 3" }}>
                <img
                  src={photo.imageUrl}
                  alt={`찍은 사진 ${photo.id}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="px-4 py-3 text-sm font-medium text-slate-600">
                촬영일 {photo.takenAt}
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
