/**
 * CompositionCanvas Component
 * 실시간 배경 제거 + AI 동반자 영상 합성
 *
 * VideoComposition 로직을 재사용하되, PhotoBooth용으로 최적화
 */

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";

interface VideoLayer {
  id: string;
  name: string;
  type: "background" | "user";
  x: number;
  y: number;
  width: number;
  height: number;
  draggable: boolean;
}

interface CompositionCanvasProps {
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onBgRemovalReady?: (ready: boolean) => void;
  onResetLayerReady?: (resetFn: (layerId: string) => void) => void;
  className?: string;
}

export const CompositionCanvas: React.FC<CompositionCanvasProps> = ({
  onCanvasReady,
  onBgRemovalReady,
  onResetLayerReady,
  className = "",
}) => {
  const {
    compositionConfig,
    countdown,
    layers,
    setLayers,
    isCapturing,
    videoUrls,
  } = usePhotoBoothStore();
  const [isActive, setIsActive] = useState(false);
  const [fps, setFps] = useState(0);
  const [countdownValue, setCountdownValue] = useState(3);
  const onCompleteRef = useRef<(() => void) | undefined>(undefined);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  // 초기 레이어 위치 저장
  const initialVideoLayers: VideoLayer[] = [
    {
      id: "bg",
      name: "AI 영상",
      type: "background",
      x: 50,
      y: 50,
      width: 270,
      height: 480,
      draggable: true,
    },
    {
      id: "user",
      name: "내 스트림",
      type: "user",
      x: 400,
      y: 150,
      width: 400,
      height: 300,
      draggable: true,
    },
  ];

  // 드래그 앤 드롭 상태
  const [videoLayers, setVideoLayers] =
    useState<VideoLayer[]>(initialVideoLayers);
  const [selectedLayer, setSelectedLayer] = useState<VideoLayer | null>(null);
  const [resizingLayer, setResizingLayer] = useState<VideoLayer | null>(null);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null); // 'nw', 'ne', 'sw', 'se'
  const [hoverHandle, setHoverHandle] = useState<string | null>(null); // hover 중인 핸들
  const [hoverLayer, setHoverLayer] = useState<VideoLayer | null>(null); // hover 중인 레이어
  const tempHiddenSelectionRef = useRef(false); // 캡처 시 임시로 선택 숨김 (ref로 즉시 반영)
  const selectedLayerRef = useRef<VideoLayer | null>(null);
  const resizingLayerRef = useRef<VideoLayer | null>(null);
  const resizeHandleRef = useRef<string | null>(null);
  const resizeStartSizeRef = useRef({ width: 0, height: 0, x: 0, y: 0 });
  const resizeStartMouseRef = useRef({ x: 0, y: 0 });

  // 개별 레이어 리셋 함수
  const resetLayer = useCallback((layerId: string) => {
    const initialLayer = initialVideoLayers.find(
      (layer) => layer.id === layerId,
    );
    if (!initialLayer) return;

    setVideoLayers((prev) =>
      prev.map((layer) => (layer.id === layerId ? { ...initialLayer } : layer)),
    );
  }, []);

  const videoLayersRef = useRef(videoLayers);
  const [draggedLayer, setDraggedLayer] = useState<VideoLayer | null>(null);
  const draggedLayerRef = useRef<VideoLayer | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const shouldReorderRef = useRef(false);

  // videoLayers가 변경될 때 selectedLayer 동기화
  useEffect(() => {
    if (selectedLayer) {
      const updatedLayer = videoLayers.find((l) => l.id === selectedLayer.id);
      if (updatedLayer) {
        setSelectedLayer(updatedLayer);
      }
    }
  }, [videoLayers]);

  // ref 동기화
  useEffect(() => {
    videoLayersRef.current = videoLayers;
  }, [videoLayers]);

  // photoBoothStore의 layers 순서와 동기화
  useEffect(() => {
    setVideoLayers((prev) => {
      // layers의 순서대로 videoLayers를 재정렬
      const orderedLayers = [...prev].sort((a, b) => {
        const aIndex = layers.findIndex((l) => l.id === a.id);
        const bIndex = layers.findIndex((l) => l.id === b.id);
        return aIndex - bIndex;
      });
      return orderedLayers;
    });
  }, [layers]);

  useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  useEffect(() => {
    draggedLayerRef.current = draggedLayer;
  }, [draggedLayer]);

  useEffect(() => {
    selectedLayerRef.current = selectedLayer;
  }, [selectedLayer]);

  useEffect(() => {
    resizingLayerRef.current = resizingLayer;
  }, [resizingLayer]);

  useEffect(() => {
    resizeHandleRef.current = resizeHandle;
  }, [resizeHandle]);

  // Refs
  const idleVideoRef = useRef<HTMLVideoElement>(null); // 준비 자세 영상
  const poseVideoRef = useRef<HTMLVideoElement>(null); // 포즈 영상
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // 렌더링 상태
  const animationIdRef = useRef<number>(0);
  const lastFrameTimeRef = useRef(0);
  const fpsHistoryRef = useRef<number[]>([]);
  const lastMetricsUpdateRef = useRef(0);
  const isProcessingFrameRef = useRef(false);

  // 더블 버퍼링
  const lastValidForegroundRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // 배경 제거 Hook
  const {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef: bgRemovalOutputRef,
    processFrame,
    reset: resetBgRemoval,
    isReady: isBgRemovalReady,
  } = useBackgroundRemoval();

  // countdown.onComplete를 ref에 저장
  useEffect(() => {
    onCompleteRef.current = countdown.onComplete;
  }, [countdown.onComplete]);

  // isCapturing 상태에 따라 포즈 영상 제어
  useEffect(() => {
    const poseVideo = poseVideoRef.current;
    if (!poseVideo) return;

    if (isCapturing) {
      // 촬영 시작: 포즈 영상을 처음부터 재생
      poseVideo.currentTime = 0;
      poseVideo.play().catch((err) => {
        console.error("[CompositionCanvas] 포즈 영상 재생 오류:", err);
      });
    } else {
      // 촬영 종료: 포즈 영상 일시정지 및 처음으로 되돌림
      poseVideo.pause();
      poseVideo.currentTime = 0;
    }
  }, [isCapturing]);

  // isBgRemovalReady 변경 시 콜백 호출
  useEffect(() => {
    if (onBgRemovalReady) {
      onBgRemovalReady(isBgRemovalReady);
    }
  }, [isBgRemovalReady, onBgRemovalReady]);

  // resetLayer 함수 전달
  useEffect(() => {
    if (onResetLayerReady) {
      onResetLayerReady(resetLayer);
    }
  }, [onResetLayerReady, resetLayer]);

  // 카메라 시작
  const startCamera = async () => {
    try {
      // 기존 스트림이 있으면 먼저 중지
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      });

      streamRef.current = stream;

      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;

        // play() 중복 호출 방지
        if (userVideoRef.current.paused) {
          try {
            await userVideoRef.current.play();
          } catch (playErr) {
            // AbortError 무시 (새 로드 요청에 의한 중단)
            if ((playErr as Error).name !== "AbortError") {
              throw playErr;
            }
          }
        }
      }
    } catch (err) {
      console.error("[CompositionCanvas] 카메라 오류:", err);
    }
  };

  // 카메라 중지
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }
  };

  // 마우스 위치를 Canvas 좌표로 변환
  const getCanvasMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = outputCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = compositionConfig.canvasWidth / rect.width;
    const scaleY = compositionConfig.canvasHeight / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // 특정 위치의 레이어 찾기 (역순으로 검사 - 위에 그려진 것부터)
  const getLayerAtPos = (x: number, y: number): VideoLayer | null => {
    for (let i = videoLayers.length - 1; i >= 0; i--) {
      const layer = videoLayers[i];
      if (!layer.draggable) continue;

      if (
        x >= layer.x &&
        x <= layer.x + layer.width &&
        y >= layer.y &&
        y <= layer.y + layer.height
      ) {
        return layer;
      }
    }
    return null;
  };

  // 리사이즈 핸들 위치 확인 (모서리 영역)
  const getResizeHandle = (
    layer: VideoLayer,
    x: number,
    y: number,
  ): string | null => {
    const handleSize = 20; // 핸들 영역 크기

    // 북서(nw)
    if (
      x >= layer.x - handleSize / 2 &&
      x <= layer.x + handleSize / 2 &&
      y >= layer.y - handleSize / 2 &&
      y <= layer.y + handleSize / 2
    ) {
      return "nw";
    }
    // 북동(ne)
    if (
      x >= layer.x + layer.width - handleSize / 2 &&
      x <= layer.x + layer.width + handleSize / 2 &&
      y >= layer.y - handleSize / 2 &&
      y <= layer.y + handleSize / 2
    ) {
      return "ne";
    }
    // 남서(sw)
    if (
      x >= layer.x - handleSize / 2 &&
      x <= layer.x + handleSize / 2 &&
      y >= layer.y + layer.height - handleSize / 2 &&
      y <= layer.y + layer.height + handleSize / 2
    ) {
      return "sw";
    }
    // 남동(se)
    if (
      x >= layer.x + layer.width - handleSize / 2 &&
      x <= layer.x + layer.width + handleSize / 2 &&
      y >= layer.y + layer.height - handleSize / 2 &&
      y <= layer.y + layer.height + handleSize / 2
    ) {
      return "se";
    }

    return null;
  };

  // 마우스 다운: 드래그 또는 리사이즈 시작
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    // 먼저 선택된 레이어가 있으면 리사이즈 핸들 확인
    if (selectedLayer) {
      const handle = getResizeHandle(selectedLayer, pos.x, pos.y);
      if (handle) {
        // 리사이즈 시작
        setResizingLayer(selectedLayer);
        setResizeHandle(handle);
        resizeStartSizeRef.current = {
          width: selectedLayer.width,
          height: selectedLayer.height,
          x: selectedLayer.x,
          y: selectedLayer.y,
        };
        resizeStartMouseRef.current = { x: pos.x, y: pos.y };
        return;
      }
    }

    // 리사이즈 핸들이 아니면 레이어 찾기
    const layer = getLayerAtPos(pos.x, pos.y);

    if (layer) {
      // 레이어 선택
      setSelectedLayer(layer);

      // 드래그 시작
      setIsDragging(true);
      setDraggedLayer(layer);
      dragOffsetRef.current = {
        x: pos.x - layer.x,
        y: pos.y - layer.y,
      };

      shouldReorderRef.current = true;
    } else {
      // 빈 공간 클릭 시 선택 해제
      setSelectedLayer(null);
    }
  };

  // 마우스 이동: 드래그 또는 리사이즈 중 업데이트
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    if (resizingLayer && resizeHandle) {
      // 리사이즈 중
      const deltaX = pos.x - resizeStartMouseRef.current.x;
      const deltaY = pos.y - resizeStartMouseRef.current.y;

      setVideoLayers((prev) =>
        prev.map((layer) => {
          if (layer.id === resizingLayer.id) {
            let newWidth = resizeStartSizeRef.current.width;
            let newHeight = resizeStartSizeRef.current.height;
            let newX = resizeStartSizeRef.current.x;
            let newY = resizeStartSizeRef.current.y;

            const minSize = 50; // 최소 크기

            switch (resizeHandle) {
              case "se": // 남동 (오른쪽 아래)
                newWidth = Math.max(
                  minSize,
                  resizeStartSizeRef.current.width + deltaX,
                );
                newHeight = Math.max(
                  minSize,
                  resizeStartSizeRef.current.height + deltaY,
                );
                break;
              case "sw": // 남서 (왼쪽 아래)
                newWidth = Math.max(
                  minSize,
                  resizeStartSizeRef.current.width - deltaX,
                );
                newHeight = Math.max(
                  minSize,
                  resizeStartSizeRef.current.height + deltaY,
                );
                newX =
                  resizeStartSizeRef.current.x +
                  (resizeStartSizeRef.current.width - newWidth);
                break;
              case "ne": // 북동 (오른쪽 위)
                newWidth = Math.max(
                  minSize,
                  resizeStartSizeRef.current.width + deltaX,
                );
                newHeight = Math.max(
                  minSize,
                  resizeStartSizeRef.current.height - deltaY,
                );
                newY =
                  resizeStartSizeRef.current.y +
                  (resizeStartSizeRef.current.height - newHeight);
                break;
              case "nw": // 북서 (왼쪽 위)
                newWidth = Math.max(
                  minSize,
                  resizeStartSizeRef.current.width - deltaX,
                );
                newHeight = Math.max(
                  minSize,
                  resizeStartSizeRef.current.height - deltaY,
                );
                newX =
                  resizeStartSizeRef.current.x +
                  (resizeStartSizeRef.current.width - newWidth);
                newY =
                  resizeStartSizeRef.current.y +
                  (resizeStartSizeRef.current.height - newHeight);
                break;
            }

            return {
              ...layer,
              width: newWidth,
              height: newHeight,
              x: newX,
              y: newY,
            };
          }
          return layer;
        }),
      );
    } else if (isDragging && draggedLayer) {
      // 드래그 중: 위치 업데이트
      setVideoLayers((prev) =>
        prev.map((layer) => {
          if (layer.id === draggedLayer.id) {
            const halfWidth = layer.width / 2;
            const halfHeight = layer.height / 2;

            const newX = Math.max(
              -halfWidth,
              Math.min(
                pos.x - dragOffsetRef.current.x,
                compositionConfig.canvasWidth - halfWidth,
              ),
            );
            const newY = Math.max(
              -halfHeight,
              Math.min(
                pos.y - dragOffsetRef.current.y,
                compositionConfig.canvasHeight - halfHeight,
              ),
            );
            return { ...layer, x: newX, y: newY };
          }
          return layer;
        }),
      );
    } else {
      // hover 상태 체크
      if (!isDragging && !resizingLayer) {
        // 선택된 레이어가 있으면 리사이즈 핸들 확인
        if (selectedLayer) {
          const handle = getResizeHandle(selectedLayer, pos.x, pos.y);
          setHoverHandle(handle);
        } else {
          setHoverHandle(null);
        }

        // 레이어 위에 마우스가 있는지 확인
        const layer = getLayerAtPos(pos.x, pos.y);
        setHoverLayer(layer);
      }
    }
  };

  // 마우스 업: 드래그 또는 리사이즈 종료
  const handleMouseUp = () => {
    if (resizingLayer) {
      // 리사이즈 종료
      setResizingLayer(null);
      setResizeHandle(null);
    } else if (isDragging) {
      // 드래그 종료 시 레이어를 맨 앞으로 이동
      if (shouldReorderRef.current && draggedLayer) {
        setVideoLayers((prev) => {
          const newLayers = [...prev];
          const index = newLayers.findIndex((l) => l.id === draggedLayer.id);
          if (index !== -1) {
            const [movedLayer] = newLayers.splice(index, 1);
            newLayers.unshift(movedLayer);
          }
          return newLayers;
        });

        const newStoreLayersOrder = [...layers];
        const storeIndex = newStoreLayersOrder.findIndex(
          (l) => l.id === draggedLayer.id,
        );
        if (storeIndex !== -1) {
          const [movedStoreLayer] = newStoreLayersOrder.splice(storeIndex, 1);
          newStoreLayersOrder.unshift(movedStoreLayer);
          setLayers(newStoreLayersOrder);
        }

        shouldReorderRef.current = false;
      }

      setIsDragging(false);
      setDraggedLayer(null);
    }
  };

  // 마우스가 Canvas를 벗어남: 드래그 또는 리사이즈 종료
  const handleMouseLeave = () => {
    if (resizingLayer) {
      setResizingLayer(null);
      setResizeHandle(null);
    } else if (isDragging) {
      if (shouldReorderRef.current && draggedLayer) {
        setVideoLayers((prev) => {
          const newLayers = [...prev];
          const index = newLayers.findIndex((l) => l.id === draggedLayer.id);
          if (index !== -1) {
            const [movedLayer] = newLayers.splice(index, 1);
            newLayers.unshift(movedLayer);
          }
          return newLayers;
        });

        const newStoreLayersOrder = [...layers];
        const storeIndex = newStoreLayersOrder.findIndex(
          (l) => l.id === draggedLayer.id,
        );
        if (storeIndex !== -1) {
          const [movedStoreLayer] = newStoreLayersOrder.splice(storeIndex, 1);
          newStoreLayersOrder.unshift(movedStoreLayer);
          setLayers(newStoreLayersOrder);
        }

        shouldReorderRef.current = false;
      }

      setIsDragging(false);
      setDraggedLayer(null);
    }
  };

  // 합성 루프
  useEffect(() => {
    if (!isActive || !isBgRemovalReady) return;

    const idleVideo = idleVideoRef.current;
    const poseVideo = poseVideoRef.current;
    const userVideo = userVideoRef.current;
    const outputCanvas = outputCanvasRef.current;
    const bgRemovalCanvas = bgRemovalOutputRef.current;

    if (
      !idleVideo ||
      !poseVideo ||
      !userVideo ||
      !outputCanvas ||
      !bgRemovalCanvas
    ) {
      return;
    }

    // 촬영 상태에 따라 적절한 비디오 선택
    const bgVideo = isCapturing ? poseVideo : idleVideo;

    const ctx = outputCanvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) return;

    // Canvas 크기 설정
    outputCanvas.width = compositionConfig.canvasWidth;
    outputCanvas.height = compositionConfig.canvasHeight;

    // 오프스크린 Canvas 초기화
    if (!offscreenCanvasRef.current) {
      const offscreen = document.createElement("canvas");
      offscreen.width = compositionConfig.canvasWidth;
      offscreen.height = compositionConfig.canvasHeight;
      offscreenCanvasRef.current = offscreen;
    }

    // 이전 프레임 보존용 Canvas
    if (!lastValidForegroundRef.current) {
      const prevFrame = document.createElement("canvas");
      prevFrame.width = compositionConfig.userWidth;
      prevFrame.height = compositionConfig.userHeight;
      lastValidForegroundRef.current = prevFrame;
    }

    lastFrameTimeRef.current = performance.now();
    fpsHistoryRef.current = [];

    const compositionLoop = () => {
      if (!isActive) return;

      const now = performance.now();
      const delta = now - lastFrameTimeRef.current;

      // FPS 제한
      const frameInterval = 1000 / compositionConfig.targetFps;
      if (delta < frameInterval - 1) {
        animationIdRef.current = requestAnimationFrame(compositionLoop);
        return;
      }

      // FPS 계산 (throttle)
      if (delta > 0) {
        const currentFps = Math.round(1000 / delta);
        fpsHistoryRef.current.push(currentFps);
        if (fpsHistoryRef.current.length > 60) fpsHistoryRef.current.shift();

        if (now - lastMetricsUpdateRef.current > 500) {
          const avgFps =
            fpsHistoryRef.current.reduce((a, b) => a + b, 0) /
            fpsHistoryRef.current.length;
          setFps(Math.round(avgFps));
          lastMetricsUpdateRef.current = now;
        }
      }

      lastFrameTimeRef.current = now;

      try {
        // 1. 배경 제거 (비동기)
        if (userVideo.readyState >= 2 && !isProcessingFrameRef.current) {
          isProcessingFrameRef.current = true;
          processFrame(userVideo)
            .then(() => {
              // Frame Holding
              const prevFrameCtx =
                lastValidForegroundRef.current?.getContext("2d");
              if (
                prevFrameCtx &&
                bgRemovalCanvas &&
                bgRemovalCanvas.width > 0
              ) {
                prevFrameCtx.clearRect(
                  0,
                  0,
                  compositionConfig.userWidth,
                  compositionConfig.userHeight,
                );
                prevFrameCtx.drawImage(
                  bgRemovalCanvas,
                  0,
                  0,
                  compositionConfig.userWidth,
                  compositionConfig.userHeight,
                );
              }
            })
            .finally(() => {
              isProcessingFrameRef.current = false;
            });
        }

        // 2. 합성 렌더링 (레이어 기반)
        if (bgVideo.readyState >= 2 && offscreenCanvasRef.current) {
          const offscreenCtx = offscreenCanvasRef.current.getContext("2d");
          if (!offscreenCtx) return;

          // 매 프레임마다 완전히 클리어 (잔상 방지)
          offscreenCtx.fillStyle = "#F3F5FB";
          offscreenCtx.fillRect(
            0,
            0,
            compositionConfig.canvasWidth,
            compositionConfig.canvasHeight,
          );

          // 레이어 순서대로 그리기 (index 0이 맨 앞에 오도록 역순으로 그림)
          [...videoLayersRef.current].reverse().forEach((layer) => {
            if (layer.type === "background" && bgVideo.readyState >= 2) {
              // AI 동반자 영상
              offscreenCtx.globalCompositeOperation = "source-over";
              offscreenCtx.drawImage(
                bgVideo,
                layer.x,
                layer.y,
                layer.width,
                layer.height,
              );

              // 드래그 또는 리사이즈 중일 때, 또는 선택된 레이어일 때 테두리 및 핸들 표시
              // 단, 캡처 중에는 숨김
              if (
                !tempHiddenSelectionRef.current &&
                layer.draggable &&
                ((isDraggingRef.current &&
                  draggedLayerRef.current?.id === layer.id) ||
                  resizingLayerRef.current?.id === layer.id ||
                  selectedLayerRef.current?.id === layer.id)
              ) {
                offscreenCtx.strokeStyle = "#4CAF50";
                offscreenCtx.lineWidth = 2;
                offscreenCtx.strokeRect(
                  layer.x,
                  layer.y,
                  layer.width,
                  layer.height,
                );

                // 리사이즈 핸들 그리기
                const handleSize = 12;
                offscreenCtx.fillStyle = "#4CAF50";
                // 북서
                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize,
                );
                // 북동
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize,
                );
                // 남서
                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize,
                );
                // 남동
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize,
                );
              }
            } else if (layer.type === "user") {
              // 사용자 영상 (배경 제거된) - 좌우반전 적용
              if (
                lastValidForegroundRef.current &&
                lastValidForegroundRef.current.width > 0
              ) {
                offscreenCtx.save(); // 현재 상태 저장

                // 좌우반전을 위한 transform 설정
                offscreenCtx.translate(layer.x + layer.width, layer.y);
                offscreenCtx.scale(-1, 1);

                // 배경 제거된 사용자 영상 그리기 (좌우반전)
                offscreenCtx.globalCompositeOperation = "source-over";
                offscreenCtx.drawImage(
                  lastValidForegroundRef.current,
                  0,
                  0,
                  layer.width,
                  layer.height,
                );

                offscreenCtx.restore(); // 상태 복원

                // 드래그 또는 리사이즈 중일 때, 또는 선택된 레이어일 때 테두리 및 핸들 표시
                // 단, 캡처 중에는 숨김
                if (
                  !tempHiddenSelectionRef.current &&
                  layer.draggable &&
                  ((isDraggingRef.current &&
                    draggedLayerRef.current?.id === layer.id) ||
                    resizingLayerRef.current?.id === layer.id ||
                    selectedLayerRef.current?.id === layer.id)
                ) {
                  offscreenCtx.strokeStyle = "#4CAF50";
                  offscreenCtx.lineWidth = 2;
                  offscreenCtx.strokeRect(
                    layer.x,
                    layer.y,
                    layer.width,
                    layer.height,
                  );

                  // 리사이즈 핸들 그리기
                  const handleSize = 12;
                  offscreenCtx.fillStyle = "#4CAF50";
                  // 북서
                  offscreenCtx.fillRect(
                    layer.x - handleSize / 2,
                    layer.y - handleSize / 2,
                    handleSize,
                    handleSize,
                  );
                  // 북동
                  offscreenCtx.fillRect(
                    layer.x + layer.width - handleSize / 2,
                    layer.y - handleSize / 2,
                    handleSize,
                    handleSize,
                  );
                  // 남서
                  offscreenCtx.fillRect(
                    layer.x - handleSize / 2,
                    layer.y + layer.height - handleSize / 2,
                    handleSize,
                    handleSize,
                  );
                  // 남동
                  offscreenCtx.fillRect(
                    layer.x + layer.width - handleSize / 2,
                    layer.y + layer.height - handleSize / 2,
                    handleSize,
                    handleSize,
                  );
                }
              }
            }
          });

          // 메인 Canvas에 복사
          ctx.clearRect(
            0,
            0,
            compositionConfig.canvasWidth,
            compositionConfig.canvasHeight,
          );
          ctx.drawImage(offscreenCanvasRef.current, 0, 0);
        }
      } catch (err) {
        console.error("[CompositionCanvas] 렌더링 오류:", err);
      }

      animationIdRef.current = requestAnimationFrame(compositionLoop);
    };

    compositionLoop();

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = 0;
      }
    };
  }, [
    isActive,
    isBgRemovalReady,
    compositionConfig,
    processFrame,
    bgRemovalOutputRef,
    isCapturing,
  ]);

  // 카운트다운 로직
  useEffect(() => {
    // 기존 interval 정리
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    if (!countdown.isActive) {
      setCountdownValue(3);
      return;
    }

    setCountdownValue(3);

    const intervalId = setInterval(() => {
      setCountdownValue((prev) => {
        if (prev <= 1) {
          clearInterval(intervalId);
          countdownIntervalRef.current = null;

          // 캡처 직전에 선택 상태 임시로 숨김 (ref로 즉시 반영)
          tempHiddenSelectionRef.current = true;

          // ref에 저장된 콜백 실행
          if (onCompleteRef.current) {
            // 다음 프레임에서 캡처 (border가 사라진 프레임)
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                if (onCompleteRef.current) {
                  onCompleteRef.current();
                }
                // 캡처 후 선택 상태 완전히 해제
                tempHiddenSelectionRef.current = false;
                setSelectedLayer(null);
              });
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    countdownIntervalRef.current = intervalId;

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [countdown.isActive]);

  // 초기화
  useEffect(() => {
    let isMounted = true; // cleanup 플래그

    const init = async () => {
      if (!isMounted) return;

      await startCamera();

      if (!isMounted) return;

      const idleVideo = idleVideoRef.current;
      const poseVideo = poseVideoRef.current;
      if (!idleVideo || !poseVideo) return;

      // 준비 자세 영상 설정 및 로드
      idleVideo.src = videoUrls.idleVideoUrl;
      idleVideo.loop = true;
      idleVideo.muted = true;
      idleVideo.preload = "auto";
      idleVideo.playsInline = true;

      // 포즈 영상 설정 및 로드
      poseVideo.src = videoUrls.poseVideoUrl;
      poseVideo.loop = true;
      poseVideo.muted = true;
      poseVideo.preload = "auto";
      poseVideo.playsInline = true;

      // 두 비디오 모두 로드 대기
      await Promise.all([
        new Promise<void>((resolve) => {
          if (!isMounted) return resolve();
          idleVideo.onloadeddata = () => resolve();
          idleVideo.onerror = (err) => {
            console.warn("[CompositionCanvas] 준비 영상 로드 경고:", err);
            resolve();
          };
        }),
        new Promise<void>((resolve) => {
          if (!isMounted) return resolve();
          poseVideo.onloadeddata = () => resolve();
          poseVideo.onerror = (err) => {
            console.warn("[CompositionCanvas] 포즈 영상 로드 경고:", err);
            resolve();
          };
        }),
      ]);

      if (!isMounted) return;

      // 준비 영상만 재생 (포즈 영상은 촬영 시작 시 재생)
      try {
        await idleVideo.play();
      } catch (playErr) {
        if ((playErr as Error).name !== "AbortError") {
          console.error("[CompositionCanvas] 배경 영상 재생 오류:", playErr);
        }
      }

      if (!isMounted) return;

      setIsActive(true);

      // Canvas 준비 콜백
      if (outputCanvasRef.current && onCanvasReady) {
        onCanvasReady(outputCanvasRef.current);
      }
    };

    init();

    return () => {
      isMounted = false;
      setIsActive(false);
      stopCamera();
      resetBgRemoval();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrls.idleVideoUrl, videoUrls.poseVideoUrl]); // onCanvasReady, resetBgRemoval 제거

  // 커서 스타일 계산
  const getCursorStyle = () => {
    if (resizingLayer && resizeHandle) {
      switch (resizeHandle) {
        case "nw":
          return "nwse-resize";
        case "ne":
          return "nesw-resize";
        case "sw":
          return "nesw-resize";
        case "se":
          return "nwse-resize";
      }
    }
    if (hoverHandle) {
      // hover 중인 핸들에 따라 커서 변경
      switch (hoverHandle) {
        case "nw":
          return "nwse-resize";
        case "ne":
          return "nesw-resize";
        case "sw":
          return "nesw-resize";
        case "se":
          return "nwse-resize";
      }
    }
    if (isDragging) return "grabbing";
    // 레이어 위에 hover 중일 때만 grab, 아니면 default
    if (hoverLayer) return "grab";
    return "default";
  };

  return (
    <div className={`relative ${className}`}>
      {/* 메인 출력 Canvas */}
      <div className="w-full h-full overflow-hidden rounded-lg">
        <canvas
          ref={outputCanvasRef}
          width={compositionConfig.canvasWidth}
          height={compositionConfig.canvasHeight}
          className="w-full h-full object-contain bg-white"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: getCursorStyle() }}
        />
      </div>

      {/* 카운트다운 오버레이 - 오른쪽 상단 */}
      {countdown.isActive && countdownValue > 0 && (
        <div className="absolute top-8 right-8 flex items-center justify-center pointer-events-none z-20">
          <div className="relative">
            {/* 배경 구체 */}
            <div className="absolute inset-0 bg-black/40 rounded-full blur-xl"></div>
            {/* 카운트 숫자 */}
            <div className="relative text-8xl font-bold text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.5)] animate-pulse">
              {countdownValue}
            </div>
          </div>
        </div>
      )}

      {/* FPS 표시 */}
      <div className="absolute top-4 right-4 px-3 py-1.5 bg-black/70 text-white text-sm font-mono rounded">
        {fps} FPS
      </div>

      {/* MediaPipe 준비 상태 */}
      {!isBgRemovalReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p>AI 초기화 중...</p>
          </div>
        </div>
      )}

      {/* 숨겨진 요소들 */}
      <div className="hidden">
        <video ref={idleVideoRef} playsInline muted loop preload="auto" />
        <video ref={poseVideoRef} playsInline muted loop preload="auto" />
        <video ref={userVideoRef} playsInline muted autoPlay />
        <canvas ref={inputCanvasRef} />
        <canvas ref={maskCanvasRef} />
        <canvas ref={bgRemovalOutputRef} />
      </div>
    </div>
  );
};
