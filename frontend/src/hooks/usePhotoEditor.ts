import { useEffect, useRef, useState, useCallback } from "react";
import {
  Canvas,
  Image as FabricImage,
  Object as FabricObject,
  PencilBrush,
  Control as FabricControl,
} from "fabric";

// 커스텀 삭제 컨트롤 등록
if (!(FabricObject.prototype as any).controls?.deleteControl) {
  (FabricObject.prototype as any).controls = {
    ...((FabricObject.prototype as any).controls || {}),
    deleteControl: new FabricControl({
      x: 0.5,
      y: -0.5,
      offsetY: -16,
      offsetX: 16,
      cursorStyle: "pointer",
      // mouseUpHandler 대신 사용하는 안전한 삭제 로직
      mouseUpHandler: function (eventData, transform: any) {
        const target = transform.target;
        if (!target) return false;

        const canvas = target.canvas;
        if (canvas) {
          canvas.remove(target);

          // 드로잉 히스토리 동기화
          if (
            typeof window !== "undefined" &&
            (window as any).drawingHistoryRef
          ) {
            (window as any).drawingHistoryRef.current = (
              window as any
            ).drawingHistoryRef.current.filter((obj: any) => obj !== target);
          }

          canvas.requestRenderAll();
          // 리액트 UI 갱신을 위해 필요한 경우 추가 로직 실행
        }
        return true;
      },
      render: (ctx, left, top) => {
        // ... (기존 render 코드는 동일하게 유지) ...
        ctx.save();
        ctx.translate(left, top);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, 2 * Math.PI, false);
        ctx.fillStyle = "#fff";
        ctx.shadowColor = "rgba(0,0,0,0.15)";
        ctx.shadowBlur = 2;
        ctx.fill();
        ctx.strokeStyle = "#e53e3e";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, 6);
        ctx.moveTo(6, -6);
        ctx.lineTo(-6, 6);
        ctx.stroke();
        ctx.restore();
      },
    }),
  };
}

import {
  filterPresets,
  type FilterType,
} from "@/utils/photoEditor/filterPresets";

export type DrawingOptions = {
  color: string;
  width: number;
};

export const usePhotoEditor = (imageUrl: string | null) => {
  const [backgroundImage, setBackgroundImage] = useState<FabricImage | null>(
    null,
  );
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [drawingOptions, setDrawingOptions] = useState<DrawingOptions>({
    color: "#000000",
    width: 5,
  });

  // 드로잉 선만 저장
  const drawingHistoryRef = useRef<FabricObject[]>([]);
  const [, setUpdateCounter] = useState(0);

  const [currentFilter, setCurrentFilter] = useState<FilterType>("none");

  const canvasRef = useRef<Canvas | null>(null);
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const imageLoadedRef = useRef<string | null>(null);

  const drawingOptionsRef = useRef<DrawingOptions>(drawingOptions);
  const backgroundImageRef = useRef<FabricImage | null>(backgroundImage);
  const currentFilterRef = useRef<FilterType>(currentFilter);

  useEffect(() => {
    drawingOptionsRef.current = drawingOptions;
  }, [drawingOptions]);

  useEffect(() => {
    backgroundImageRef.current = backgroundImage;
  }, [backgroundImage]);

  useEffect(() => {
    currentFilterRef.current = currentFilter;
  }, [currentFilter]);

  // ✨ triggerUpdate를 useCallback으로 안정화
  const triggerUpdate = useCallback(() => {
    setUpdateCounter((prev) => prev + 1);
  }, []);

  // ✨ 이미지 로드 함수를 useCallback으로 감싸기
  const loadImage = useCallback(
    async (url: string) => {
      if (!canvasRef.current) return;

      if (imageLoadedRef.current === url) {
        return;
      }

      imageLoadedRef.current = url;

      try {
        const img = await FabricImage.fromURL(url, {
          crossOrigin: "anonymous",
        });

        const canvas = canvasRef.current!;

        if (backgroundImageRef.current) {
          canvas.remove(backgroundImageRef.current);
        }

        const scale = Math.min(
          canvas.width! / img.width!,
          canvas.height! / img.height!,
        );

        img.set({
          scaleX: scale,
          scaleY: scale,
          selectable: false, // 선택 불가
          evented: false, // 이벤트 무시
          hasControls: false, // 컨트롤 핸들 숨김
          hasBorders: false, // 테두리 숨김
          lockMovementX: true, // X축 이동 잠금
          lockMovementY: true, // Y축 이동 잠금
          lockRotation: true, // 회전 잠금
          lockScalingX: true, // X축 크기 조절 잠금
          lockScalingY: true, // Y축 크기 조절 잠금
          originX: "center",
          originY: "center",
          left: canvas.width! / 2,
          top: canvas.height! / 2,
          objectCaching: false,
        });

        canvas.add(img);
        canvas.sendObjectToBack(img);
        setBackgroundImage(img);

        canvas.requestRenderAll();
      } catch (error) {
        console.error("Failed to load image:", error);
        imageLoadedRef.current = null;
      }
    },
    [triggerUpdate],
  );

  // Canvas 초기화
  const initCanvas = useCallback(
    (element: HTMLCanvasElement) => {
      if (canvasRef.current) {
        canvasRef.current.dispose();
      }

      const canvas = new Canvas(element, {
        width: 600,
        height: 800,
        backgroundColor: "#ffffff",
        isDrawingMode: false,
        preserveObjectStacking: true, // 객체 순서 유지
      });

      // 드로잉 히스토리 ref를 window에 등록 (컨트롤에서 접근 위함)
      if (typeof window !== "undefined") {
        (window as any).drawingHistoryRef = drawingHistoryRef;
      }

      canvasRef.current = canvas;
      canvasElementRef.current = element;

      if (imageUrl) {
        loadImage(imageUrl);
      }

      return canvas;
    },
    [imageUrl, loadImage],
  );

  const waitForImageReady = (
    image: import("fabric").Image,
    callback: () => void,
    retry = 0,
  ) => {
    const imgEl = (image as any)._element || image.getElement?.();
    if (imgEl && imgEl.naturalWidth) {
      callback();
    } else if (retry < 10) {
      setTimeout(() => waitForImageReady(image, callback, retry + 1), 30);
    }
  };

  const applyFilterToImage = useCallback((filterName: FilterType) => {
    if (!canvasRef.current || !backgroundImageRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const image = backgroundImageRef.current;

    if (filterName === "none") {
      image.filters = [];
      image.applyFilters();
    } else {
      const selectedFilter = filterPresets.find((f) => f.id === filterName);
      if (selectedFilter) {
        selectedFilter.apply(image);
      } else {
        return;
      }
    }

    image.applyFilters();
    canvas.renderAll();

    requestAnimationFrame(() => {
      canvas.renderAll();
    });

    waitForImageReady(image, () => {
      setCurrentFilter(filterName);
    });
  }, []);

  const toggleDrawingMode = useCallback((enabled: boolean) => {
    if (!canvasRef.current) return;

    canvasRef.current.isDrawingMode = enabled;
    setIsDrawingMode(enabled);

    if (enabled) {
      if (
        !canvasRef.current.freeDrawingBrush ||
        !(canvasRef.current.freeDrawingBrush instanceof PencilBrush)
      ) {
        canvasRef.current.freeDrawingBrush = new PencilBrush(canvasRef.current);
      }
      canvasRef.current.freeDrawingBrush.color =
        drawingOptionsRef.current.color;
      canvasRef.current.freeDrawingBrush.width =
        drawingOptionsRef.current.width;
    }

    canvasRef.current.renderAll();
  }, []);

  const updateDrawingOptions = useCallback(
    (options: Partial<DrawingOptions>) => {
      setDrawingOptions((prev) => {
        const next = { ...prev, ...options };
        if (canvasRef.current && canvasRef.current.isDrawingMode) {
          if (
            !canvasRef.current.freeDrawingBrush ||
            !(canvasRef.current.freeDrawingBrush instanceof PencilBrush)
          ) {
            canvasRef.current.freeDrawingBrush = new PencilBrush(
              canvasRef.current,
            );
          }
          if (options.color !== undefined) {
            canvasRef.current.freeDrawingBrush.color = next.color;
          }
          if (options.width !== undefined) {
            canvasRef.current.freeDrawingBrush.width = next.width;
          }
        }
        return next;
      });
    },
    [],
  );
  //'그림 그리기(path:created)'만 감지합니다.
  useEffect(() => {
    if (!canvasRef.current) return;

    const handlePathCreated = (e: any) => {
      // 사용자가 선을 그리면, 그 선 객체(e.path)를 히스토리 배열에 넣습니다.
      if (e.path) {
        // 드로잉에는 삭제 컨트롤을 붙이지 않음
        drawingHistoryRef.current.push(e.path);
        triggerUpdate(); // Undo 버튼 활성화를 위해 화면 갱신
      }
    };

    canvasRef.current.on("path:created", handlePathCreated);

    return () => {
      canvasRef.current?.off("path:created", handlePathCreated);
    };
  }, [triggerUpdate]);

  // ✅ 새로운 undo 함수: 마지막으로 그린 선만 쏙 지웁니다.
  const undo = useCallback(() => {
    if (!canvasRef.current || drawingHistoryRef.current.length === 0) {
      return;
    }

    // 1. 스택에서 가장 마지막 선을 꺼냅니다.
    const lastPath = drawingHistoryRef.current.pop();

    if (lastPath) {
      // 2. 캔버스에서 그 선만 삭제합니다.
      canvasRef.current.remove(lastPath);
      canvasRef.current.requestRenderAll();
      triggerUpdate();
    }
  }, [triggerUpdate]);

  const deleteSelected = useCallback(() => {
    if (!canvasRef.current) return;

    const activeObject = canvasRef.current.getActiveObject();
    if (activeObject) {
      canvasRef.current.remove(activeObject);
      canvasRef.current.renderAll();
    }
  }, []);

  const exportImage = useCallback((): string | null => {
    if (!canvasRef.current) return null;

    return canvasRef.current.toDataURL({
      format: "png",
      quality: 1,
      multiplier: 1,
    });
  }, []);

  const clearObjects = useCallback(() => {
    if (!canvasRef.current) return;

    const objects = canvasRef.current.getObjects();
    objects.forEach((obj: FabricObject) => {
      if (obj !== backgroundImageRef.current) {
        canvasRef.current!.remove(obj);
      }
    });
    drawingHistoryRef.current = [];
    triggerUpdate();

    canvasRef.current.requestRenderAll();
  }, [triggerUpdate]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (canvasRef.current) {
        canvasRef.current.dispose();
      }
    };
  }, []);

  return {
    canvas: canvasRef.current,
    canvasRef,
    canvasElementRef,
    initCanvas,
    backgroundImage,
    isDrawingMode,
    drawingOptions,
    toggleDrawingMode,
    updateDrawingOptions,
    deleteSelected,
    applyFilterToImage,
    currentFilter,
    exportImage,
    clearObjects,
    undo,
    canUndo: drawingHistoryRef.current.length > 0,
  };
};
