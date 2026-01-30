import type * as fabric from "fabric";
import { useEffect, useRef, useState } from "react";
import { filterPresets } from "@/utils/photoEditor/filterPresets";
import type { FilterType } from "@/utils/photoEditor/filterPresets";
import filterImageUrl from "@/assets/filterImage.png";

export type FabricCanvas = fabric.Canvas;
export type FabricImage = fabric.Image;

interface FilterPanelProps {
  canvas: FabricCanvas | null;
  backgroundImage: FabricImage | null;
  applyFilterToImage: (filterName: FilterType) => void;
  currentFilter: FilterType;
}

const FilterPanel = ({
  canvas,
  backgroundImage,
  applyFilterToImage,
  currentFilter,
}: FilterPanelProps) => {
  const [thumbnails, setThumbnails] = useState<{ [key: string]: string }>({});
  const generatingRef = useRef(false);

  useEffect(() => {
    // 이미 생성 중이거나 결과가 있으면 중단
    if (generatingRef.current || Object.keys(thumbnails).length > 0) return;
    generatingRef.current = true;

    const generateThumbnails = async () => {
      const { Image: FabricImage, Canvas: StaticCanvas } =
        await import("fabric");
      const thumbSize = 64;
      const thumbMap: { [key: string]: string } = {};

      try {
        // 2. 각 필터별로 썸네일을 생성합니다.
        const promises = filterPresets.map(async (filter) => {
          // 오프스크린용 캔버스 생성
          const offscreen = document.createElement("canvas");
          offscreen.width = thumbSize;
          offscreen.height = thumbSize;

          const c = new StaticCanvas(offscreen);

          // 이미지 복제 (v6에서는 clone 사용)
          const fimg = await FabricImage.fromURL(filterImageUrl);

          const scale = Math.max(
            thumbSize / fimg.width!,
            thumbSize / fimg.height!,
          );

          fimg.set({
            scaleX: scale,
            scaleY: scale,
            left: thumbSize / 2,
            top: thumbSize / 2,
            originX: "center",
            originY: "center",
          });

          // 필터 적용
          filter.apply(fimg);
          fimg.applyFilters();

          c.add(fimg);
          c.renderAll();

          const url = c.toDataURL({
            format: "png",
            multiplier: 1,
          });

          // 정리
          c.dispose();

          return { id: filter.id, url };
        });

        const results = await Promise.all(promises);
        results.forEach(({ id, url }) => {
          thumbMap[id] = url;
        });

        setThumbnails(thumbMap);
      } catch (err) {
        console.error("썸네일 생성 실패:", err);
        generatingRef.current = false;
      }
    };

    generateThumbnails();
  }, []);

  if (!canvas || !backgroundImage) {
    return (
      <div className="text-center text-gray-400">
        이미지를 먼저 불러와주세요.
      </div>
    );
  }

  const handleFilterClick = (filterName: FilterType) => {
    applyFilterToImage(filterName);
  };

  return (
    <div className="flex flex-wrap gap-4">
      {filterPresets.map((filter) => (
        <button
          key={filter.id}
          onClick={() => handleFilterClick(filter.id)}
          className="flex flex-col items-center gap-2 transition-transform duration-200 hover:scale-105"
        >
          <div
            className={`h-16 w-16 overflow-hidden rounded-md border-2 ${
              currentFilter === filter.id
                ? "border-blue-500"
                : "border-gray-200 dark:border-gray-700"
            }`}
          >
            <img
              src={thumbnails[filter.id] || filterImageUrl}
              alt={filter.name}
              className="h-full w-full object-cover"
            />
          </div>
          <span className="text-xs font-medium text-white/90">
            {filter.name}
          </span>
        </button>
      ))}
    </div>
  );
};

export { FilterPanel };
