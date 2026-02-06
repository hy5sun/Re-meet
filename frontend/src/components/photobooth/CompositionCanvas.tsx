// src/components/photobooth/CompositionCanvas.tsx
import React, { useRef, useState, useEffect, useMemo } from "react";
import { throttle } from "lodash";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";

interface VideoLayer {
  id: string;
  name: string;
  type: "ai" | "user";
  x: number;
  y: number;
  width: number;
  height: number;
  draggable: boolean;
  isAI?: boolean;
  zIndex: number;
}

import type { RoomBackground } from "@/types/background";

interface CompositionCanvasProps {
  className?: string;
  videoUrls: {
    idleVideoUrl: string;
    poseVideoUrl: string;
  };
  compositionConfig: {
    canvasWidth: number;
    canvasHeight: number;
    userWidth: number;
    userHeight: number;
    userX: number;
    userY: number;
    companionWidth: number;
    companionHeight: number;
    companionX: number;
    companionY: number;
    targetFps: number;
  };
  countdown: {
    isActive: boolean;
    onComplete?: () => void;
  };
  isCapturing: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onBgRemovalReady?: (ready: boolean) => void;
  onResetLayerReady?: (resetFn: (layerId: string) => void) => void;
  background?: RoomBackground | null;
}

const CompositionCanvas: React.FC<CompositionCanvasProps> = ({
  className = "",
  videoUrls,
  compositionConfig,
  countdown,
  isCapturing,
  onCanvasReady,
  onBgRemovalReady,
  background,
}) => {
  // Store hooks
  const myUserId = useAuthStore((state) => state.user?.id);
  const { peers, sendMove, sendResize, sendAILayer, aiLayer, setMyStream } = useWebRTCStore();
  const isHost = useRoomStore((state) => state.isHost());
  const participants = useRoomStore((state) => state.roomInfo?.participants || []);

  // Throttled WebSocket 전송 함수 (100ms 간격으로 제한)
    // 카운트다운 상태 변화 디버깅 로그
    useEffect(() => {
      if (countdown.isActive) {
        console.log('[CompositionCanvas] 카운트다운 시작', countdown);
      } else {
        console.log('[CompositionCanvas] 카운트다운 종료', countdown);
      }
    }, [countdown.isActive, countdown.count]);
  const throttledSendMove = useMemo(
    () => throttle((x: number, y: number) => sendMove(x, y), 100),
    [sendMove]
  );
  const throttledSendResize = useMemo(
    () => throttle((w: number, h: number) => sendResize(w, h), 100),
    [sendResize]
  );
  const throttledSendAILayer = useMemo(
    () => throttle((x: number, y: number, w: number, h: number) => sendAILayer(x, y, w, h), 100),
    [sendAILayer]
  );

  // Video refs
  const idleVideoRef = useRef<HTMLVideoElement>(null);
  const poseVideoRef = useRef<HTMLVideoElement>(null);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const participantVideoRefs = useRef<{ [key: string]: HTMLVideoElement }>({});

  // Canvas refs
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastValidForegroundRef = useRef<HTMLCanvasElement | null>(null);

  // ✅ 크로마키 관련 추가 Refs
  const chromaKeySenderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const peerProcessingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // ✅ 배경 이미지 캐싱용 Ref
  const cachedBgImageRef = useRef<HTMLImageElement | null>(null);
  const cachedBgUrlRef = useRef<string | null>(null);

  // useBackgroundRemoval hook
  const {
    isReady: isBgRemovalReady,
    processFrame: bgRemovalProcessFrame,
    outputCanvasRef: bgRemovalOutputRef,
    inputCanvasRef,
    maskCanvasRef,
  } = useBackgroundRemoval();

  const streamRegisteredRef = useRef(false);

  // ✅ [중요] WebRTC 스트림 등록 로직
  useEffect(() => {
    if (isBgRemovalReady && !streamRegisteredRef.current) {
      console.log('[CompositionCanvas] Initializing chroma-key sender canvas');
      
      if (!chromaKeySenderCanvasRef.current) {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        chromaKeySenderCanvasRef.current = canvas;
      }

      const timer = setTimeout(() => {
        if (chromaKeySenderCanvasRef.current) {
          try {
            const processedStream = chromaKeySenderCanvasRef.current.captureStream(30);
            console.log('[CompositionCanvas] Captured chroma-key stream tracks:', 
              processedStream.getVideoTracks().length);
            
            setMyStream(processedStream);
            streamRegisteredRef.current = true;
            console.log('[CompositionCanvas] ✅ Chroma-key stream registered to WebRTC');
          } catch (error) {
            console.error('[CompositionCanvas] Stream capture failed:', error);
          }
        }
      }, 200);

      return () => clearTimeout(timer);
    }
  }, [isBgRemovalReady, setMyStream]);

  // State
  const [isActive, setIsActive] = useState(false);
  const [fps, setFps] = useState(0);
  const [videoLayers, setVideoLayers] = useState<VideoLayer[]>([]);
  
  // Generate layers from participants
  useEffect(() => {
    if (!participants || participants.length === 0 || !myUserId) {
      setVideoLayers([]);
      return;
    }
    
    const userLayer: VideoLayer | null = participants.find(p => p.id === myUserId)
      ? {
          id: myUserId,
          name: '내 스트림',
          type: 'user',
          x: peers[myUserId]?.position?.x ?? compositionConfig.userX,
          y: peers[myUserId]?.position?.y ?? compositionConfig.userY,
          width: peers[myUserId]?.width ?? compositionConfig.userWidth,
          height: peers[myUserId]?.height ?? compositionConfig.userHeight,
          draggable: true,
          zIndex: 1,
        }
      : null;
    
    const peerLayers: VideoLayer[] = participants
      .filter(p => p.id !== myUserId)
      .map((p, idx) => {
        const peer = peers[p.id];
        return {
          id: p.id,
          name: p.nickname,
          type: 'user',
          x: peer?.position?.x ?? (compositionConfig.userX + 60 * (idx + 1)),
          y: peer?.position?.y ?? (compositionConfig.userY + 60 * (idx + 1)),
          width: peer?.width ?? compositionConfig.userWidth,
          height: peer?.height ?? compositionConfig.userHeight,
          draggable: false,
          zIndex: 2 + idx,
        };
      });
    
    const aiLayerObj: VideoLayer = {
      id: 'ai-video',
      name: 'AI 영상',
      type: 'ai',
      x: aiLayer.x,
      y: aiLayer.y,
      width: aiLayer.width,
      height: aiLayer.height,
      draggable: isHost,
      isAI: true,
      zIndex: 100,
    };
    
    const layers: VideoLayer[] = [
      ...(userLayer ? [userLayer] : []),
      ...peerLayers,
      aiLayerObj,
    ];
    
    setVideoLayers(layers);
  }, [participants, peers, compositionConfig, isHost, myUserId, aiLayer]);
  
  const [selectedLayer, setSelectedLayer] = useState<VideoLayer | null>(null);
  const [draggedLayer, setDraggedLayer] = useState<VideoLayer | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [resizingLayer, setResizingLayer] = useState<VideoLayer | null>(null);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [hoverLayer, setHoverLayer] = useState<VideoLayer | null>(null);
  const [hoverHandle, setHoverHandle] = useState<string | null>(null);
  const [countdownValue, setCountdownValue] = useState(3);

  // Refs for performance
  const videoLayersRef = useRef(videoLayers);
  
  useEffect(() => {
    videoLayersRef.current = videoLayers;
  }, [videoLayers]);
  
  const selectedLayerRef = useRef<VideoLayer | null>(null);
  const resizingLayerRef = useRef<VideoLayer | null>(null);
  const draggedLayerRef = useRef<VideoLayer | null>(null);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const resizeStartSizeRef = useRef({ width: 0, height: 0, x: 0, y: 0 });
  const resizeStartMouseRef = useRef({ x: 0, y: 0 });
  const tempHiddenSelectionRef = useRef(false);
  const onCompleteRef = useRef(countdown.onComplete);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    onCompleteRef.current = countdown.onComplete;
  }, [countdown.onComplete]);

  useEffect(() => {
    selectedLayerRef.current = selectedLayer;
  }, [selectedLayer]);

  useEffect(() => {
    resizingLayerRef.current = resizingLayer;
  }, [resizingLayer]);

  useEffect(() => {
    draggedLayerRef.current = draggedLayer;
    isDraggingRef.current = isDragging;
  }, [draggedLayer, isDragging]);

  // Animation refs
  const animationIdRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const fpsHistoryRef = useRef<number[]>([]);
  const lastMetricsUpdateRef = useRef(0);
  const isProcessingFrameRef = useRef(false);

  // 크로마키 제거 로직
  const applyChromaKeyRemoval = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      if (g > 110 && r < 100 && b < 100) {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  };

  // Camera functions
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });

      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
        userVideoRef.current.muted = true;
        try {
          await userVideoRef.current.play();
        } catch (playErr) {
          // AbortError는 새 로드 요청으로 인한 것이므로 무시 (정상 동작)
          if (playErr instanceof Error && playErr.name === "AbortError") {
            console.log("[CompositionCanvas] Video play interrupted by new load (safe to ignore)");
          } else {
            throw playErr;
          }
        }
      }
    } catch (err) {
      console.error("Error starting camera:", err);
    }
  };

  // Setup participant video elements
  useEffect(() => {
    videoLayers.forEach((layer) => {
      if (layer.type === "user") {
        if (participantVideoRefs.current[layer.id]) {
          const video = participantVideoRefs.current[layer.id];
          const stream =
            layer.id === myUserId
              ? useWebRTCStore.getState().myStream
              : peers[layer.id]?.stream || null;

          if (stream && video.srcObject !== stream) {
            video.srcObject = stream;
            video.play().catch((err) => {
              // AbortError는 새 로드 요청으로 인한 것이므로 무시
              if (err.name !== "AbortError") {
                console.warn("Video play failed:", err);
              }
            });
          }
          return;
        }

        const video = document.createElement("video");
        video.autoplay = true;
        video.muted = layer.id === myUserId;
        video.playsInline = true;

        const stream =
          layer.id === myUserId
            ? useWebRTCStore.getState().myStream
            : peers[layer.id]?.stream || null;

        if (stream) {
          video.srcObject = stream;
          video.play().catch((err) => {
            // AbortError는 새 로드 요청으로 인한 것이므로 무시
            if (err.name !== "AbortError") {
              console.warn("Video play failed:", err);
            }
          });
        } else {
          console.warn(`[CompositionCanvas] ⚠️ No stream available for ${layer.id}`);
        }

        participantVideoRefs.current[layer.id] = video;
      }
    });
  }, [videoLayers, myUserId, peers]);

  // NOTE: peer position/size 동기화는 위의 메인 useEffect(participants, peers 의존)에서 처리
  // 중복 구독 제거로 무한 루프 방지

  // Background removal ready callback
  useEffect(() => {
    if (onBgRemovalReady) {
      onBgRemovalReady(isBgRemovalReady);
    }
  }, [isBgRemovalReady, onBgRemovalReady]);

  // Pose video control
  useEffect(() => {
    const poseVideo = poseVideoRef.current;
    if (!poseVideo) return;

    if (isCapturing) {
      poseVideo.currentTime = 0;
      poseVideo.play().catch((err) => {
        // AbortError는 새 로드 요청으로 인한 것이므로 무시
        if (err.name !== "AbortError") {
          console.error("[CompositionCanvas] 포즈 영상 재생 오류:", err);
        }
      });
    } else {
      poseVideo.pause();
      poseVideo.currentTime = 0;
    }
  }, [isCapturing]);

  // Mouse helpers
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

  const getResizeHandle = (
    layer: VideoLayer,
    x: number,
    y: number
  ): string | null => {
    const handleSize = 20;

    if (
      x >= layer.x - handleSize / 2 &&
      x <= layer.x + handleSize / 2 &&
      y >= layer.y - handleSize / 2 &&
      y <= layer.y + handleSize / 2
    )
      return "nw";

    if (
      x >= layer.x + layer.width - handleSize / 2 &&
      x <= layer.x + layer.width + handleSize / 2 &&
      y >= layer.y - handleSize / 2 &&
      y <= layer.y + handleSize / 2
    )
      return "ne";

    if (
      x >= layer.x - handleSize / 2 &&
      x <= layer.x + handleSize / 2 &&
      y >= layer.y + layer.height - handleSize / 2 &&
      y <= layer.y + layer.height + handleSize / 2
    )
      return "sw";

    if (
      x >= layer.x + layer.width - handleSize / 2 &&
      x <= layer.x + layer.width + handleSize / 2 &&
      y >= layer.y + layer.height - handleSize / 2 &&
      y <= layer.y + layer.height + handleSize / 2
    )
      return "se";

    return null;
  };

  // Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    // ✅ selectedLayer가 있으면 최신 위치/크기를 videoLayersRef에서 가져옴
    if (selectedLayer) {
      const currentLayer = videoLayersRef.current.find(l => l.id === selectedLayer.id);
      if (currentLayer) {
        const handle = getResizeHandle(currentLayer, pos.x, pos.y);
        if (handle) {
          setResizingLayer(currentLayer);
          setResizeHandle(handle);
          resizeStartSizeRef.current = {
            width: currentLayer.width,
            height: currentLayer.height,
            x: currentLayer.x,
            y: currentLayer.y,
          };
          resizeStartMouseRef.current = { x: pos.x, y: pos.y };
          return;
        }
      }
    }

    const layer = getLayerAtPos(pos.x, pos.y);

    if (layer) {
      setSelectedLayer(layer);
      setIsDragging(true);
      setDraggedLayer(layer);
      dragOffsetRef.current = {
        x: pos.x - layer.x,
        y: pos.y - layer.y,
      };
    } else {
      setSelectedLayer(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    if (resizingLayer && resizeHandle) {
      const deltaX = pos.x - resizeStartMouseRef.current.x;
      const deltaY = pos.y - resizeStartMouseRef.current.y;

      setVideoLayers((prev) =>
        prev.map((layer) => {
          if (layer.id === resizingLayer.id) {
            let newWidth = resizeStartSizeRef.current.width;
            let newHeight = resizeStartSizeRef.current.height;
            let newX = resizeStartSizeRef.current.x;
            let newY = resizeStartSizeRef.current.y;

            const minSize = 50;

            switch (resizeHandle) {
              case "se":
                newWidth = Math.max(minSize, resizeStartSizeRef.current.width + deltaX);
                newHeight = Math.max(minSize, resizeStartSizeRef.current.height + deltaY);
                break;
              case "sw":
                newWidth = Math.max(minSize, resizeStartSizeRef.current.width - deltaX);
                newHeight = Math.max(minSize, resizeStartSizeRef.current.height + deltaY);
                newX = resizeStartSizeRef.current.x + (resizeStartSizeRef.current.width - newWidth);
                break;
              case "ne":
                newWidth = Math.max(minSize, resizeStartSizeRef.current.width + deltaX);
                newHeight = Math.max(minSize, resizeStartSizeRef.current.height - deltaY);
                newY = resizeStartSizeRef.current.y + (resizeStartSizeRef.current.height - newHeight);
                break;
              case "nw":
                newWidth = Math.max(minSize, resizeStartSizeRef.current.width - deltaX);
                newHeight = Math.max(minSize, resizeStartSizeRef.current.height - deltaY);
                newX = resizeStartSizeRef.current.x + (resizeStartSizeRef.current.width - newWidth);
                newY = resizeStartSizeRef.current.y + (resizeStartSizeRef.current.height - newHeight);
                break;
            }

            if (layer.id === myUserId) {
              throttledSendMove(newX, newY);
              throttledSendResize(newWidth, newHeight);
            } else if (layer.isAI && isHost) {
              throttledSendAILayer(newX, newY, newWidth, newHeight);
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
        })
      );
    } else if (isDragging && draggedLayer) {
      setVideoLayers((prev) =>
        prev.map((layer) => {
          if (layer.id === draggedLayer.id) {
            const halfWidth = layer.width / 2;
            const halfHeight = layer.height / 2;
            const newX = Math.max(
              -halfWidth,
              Math.min(pos.x - dragOffsetRef.current.x, compositionConfig.canvasWidth - halfWidth)
            );
            const newY = Math.max(
              -halfHeight,
              Math.min(pos.y - dragOffsetRef.current.y, compositionConfig.canvasHeight - halfHeight)
            );

            if (layer.id === myUserId) {
              throttledSendMove(newX, newY);
            } else if (layer.isAI && isHost) {
              throttledSendAILayer(newX, newY, layer.width, layer.height);
            }

            return { ...layer, x: newX, y: newY };
          }
          return layer;
        })
      );
    } else {
      const layer = getLayerAtPos(pos.x, pos.y);
      setHoverLayer(layer);

      // ✅ 최신 레이어 위치/크기를 기준으로 handle 체크
      if (selectedLayer) {
        const currentSelectedLayer = videoLayersRef.current.find(l => l.id === selectedLayer.id);
        if (currentSelectedLayer) {
          const handle = getResizeHandle(currentSelectedLayer, pos.x, pos.y);
          setHoverHandle(handle);
        } else {
          setHoverHandle(null);
        }
      } else {
        setHoverHandle(null);
      }
    }
  };

  const handleMouseUp = () => {
    // ✅ 드래그/리사이즈 완료 시 최종 값 즉시 전송 (throttle flush)
    const currentDraggedLayer = draggedLayerRef.current;
    const currentResizingLayer = resizingLayerRef.current;

    if (currentDraggedLayer || currentResizingLayer) {
      const targetLayer = currentResizingLayer || currentDraggedLayer;
      const layer = videoLayersRef.current.find(l => l.id === targetLayer?.id);

      if (layer) {
        if (layer.id === myUserId) {
          // 내 레이어: 최종 위치/크기 즉시 전송
          sendMove(layer.x, layer.y);
          sendResize(layer.width, layer.height);
        } else if (layer.isAI && isHost) {
          // AI 레이어: 최종 위치/크기 즉시 전송
          sendAILayer(layer.x, layer.y, layer.width, layer.height);
        }
      }
    }

    // 레이어 순서 변경은 LayerManager에서만 방장이 관리
    setIsDragging(false);
    setDraggedLayer(null);
    setResizingLayer(null);
    setResizeHandle(null);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setDraggedLayer(null);
    setResizingLayer(null);
    setResizeHandle(null);
    setHoverLayer(null);
    setHoverHandle(null);
  };

  // ✅ 배경 이미지 프리로드
  useEffect(() => {
    if (background?.backgroundType === "UPLOAD" && background.detail.imageUrl) {
      const url = background.detail.imageUrl;
      
      if (cachedBgUrlRef.current === url && cachedBgImageRef.current) {
        return;
      }

      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      
      img.onload = () => {
        cachedBgImageRef.current = img;
        cachedBgUrlRef.current = url;
        console.log('[CompositionCanvas] 배경 이미지 로드 완료:', url);
      };
      
      img.onerror = () => {
        console.error('[CompositionCanvas] 배경 이미지 로드 실패:', url);
        cachedBgImageRef.current = null;
        cachedBgUrlRef.current = null;
      };
    } else {
      cachedBgImageRef.current = null;
      cachedBgUrlRef.current = null;
    }
  }, [background]);

  // Composition render loop
  useEffect(() => {
    if (!isActive || !isBgRemovalReady) {
      return;
    }

    const idleVideo = idleVideoRef.current;
    const poseVideo = poseVideoRef.current;
    const userVideo = userVideoRef.current;
    const outputCanvas = outputCanvasRef.current;
    const bgRemovalCanvas = bgRemovalOutputRef.current;

    if (!idleVideo || !poseVideo || !userVideo || !outputCanvas || !bgRemovalCanvas) {
      return;
    }

    const bgVideo = isCapturing ? poseVideo : idleVideo;
    const ctx = outputCanvas.getContext("2d", {
      alpha: true,
      desynchronized: true,
    });

    if (!ctx) {
      return;
    }

    if (outputCanvas.width !== compositionConfig.canvasWidth) {
      outputCanvas.width = compositionConfig.canvasWidth;
      outputCanvas.height = compositionConfig.canvasHeight;
    }

    if (!offscreenCanvasRef.current) {
      const offscreen = document.createElement("canvas");
      offscreen.width = compositionConfig.canvasWidth;
      offscreen.height = compositionConfig.canvasHeight;
      offscreenCanvasRef.current = offscreen;
    } else if (offscreenCanvasRef.current.width !== compositionConfig.canvasWidth) {
      offscreenCanvasRef.current.width = compositionConfig.canvasWidth;
      offscreenCanvasRef.current.height = compositionConfig.canvasHeight;
    }

    if (!lastValidForegroundRef.current) {
      const prevFrame = document.createElement("canvas");
      prevFrame.width = compositionConfig.userWidth;
      prevFrame.height = compositionConfig.userHeight;
      lastValidForegroundRef.current = prevFrame;
    }

    lastFrameTimeRef.current = performance.now();
    fpsHistoryRef.current = [];

    const compositionLoop = async () => {
      if (!isActive) return;

      const now = performance.now();
      const delta = now - lastFrameTimeRef.current;

      const frameInterval = 1000 / compositionConfig.targetFps;
      if (delta < frameInterval - 1) {
        animationIdRef.current = requestAnimationFrame(compositionLoop);
        return;
      }

      if (delta > 0) {
        const currentFps = Math.round(1000 / delta);
        fpsHistoryRef.current.push(currentFps);
        if (fpsHistoryRef.current.length > 60) fpsHistoryRef.current.shift();

        if (now - lastMetricsUpdateRef.current > 500) {
          const avgFps =
            fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length;
          setFps(Math.round(avgFps));
          lastMetricsUpdateRef.current = now;
        }
      }

      lastFrameTimeRef.current = now;

      try {
        // 1. 배경 제거 처리
        if (userVideo.readyState >= 2 && !isProcessingFrameRef.current) {
          isProcessingFrameRef.current = true;
          try {
            await bgRemovalProcessFrame(userVideo);
            
            const sendCanvas = chromaKeySenderCanvasRef.current;
            const sendCtx = sendCanvas?.getContext('2d');
            if (sendCanvas && sendCtx) {
              sendCtx.fillStyle = '#00FF00';
              sendCtx.fillRect(0, 0, sendCanvas.width, sendCanvas.height);
              sendCtx.drawImage(bgRemovalCanvas, 0, 0, sendCanvas.width, sendCanvas.height);
            }
            
            const prevFrameCtx = lastValidForegroundRef.current?.getContext("2d");
            if (prevFrameCtx && bgRemovalCanvas && bgRemovalCanvas.width > 0 && bgRemovalCanvas.height > 0) {
              prevFrameCtx.clearRect(
                0,
                0,
                compositionConfig.userWidth,
                compositionConfig.userHeight
              );
              prevFrameCtx.drawImage(
                bgRemovalCanvas,
                0,
                0,
                compositionConfig.userWidth,
                compositionConfig.userHeight
              );
            }
          } catch (error) {
            console.error('[CompositionCanvas] Background removal error:', error);
          }
          isProcessingFrameRef.current = false;
        }

        // 2. 메인 캔버스 렌더링
        if (bgVideo.readyState >= 2 && offscreenCanvasRef.current) {
          const offscreenCtx = offscreenCanvasRef.current.getContext("2d", { alpha: true });
          if (!offscreenCtx) {
            return;
          }

          // ✅ 배경 먼저 그리기 (메인 캔버스에)
          ctx.clearRect(0, 0, compositionConfig.canvasWidth, compositionConfig.canvasHeight);
          
          if (background?.backgroundType === "COLOR" && background.detail.colorCode) {
            ctx.fillStyle = background.detail.colorCode;
            ctx.fillRect(0, 0, compositionConfig.canvasWidth, compositionConfig.canvasHeight);
          } else if (background?.backgroundType === "UPLOAD" && cachedBgImageRef.current) {
            ctx.drawImage(
              cachedBgImageRef.current,
              0,
              0,
              compositionConfig.canvasWidth,
              compositionConfig.canvasHeight
            );
          } else {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, compositionConfig.canvasWidth, compositionConfig.canvasHeight);
          }

          // ✅ offscreen에 레이어들 합성
          offscreenCtx.clearRect(
            0,
            0,
            compositionConfig.canvasWidth,
            compositionConfig.canvasHeight
          );

          const sortedLayers = [...videoLayersRef.current].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    
          sortedLayers.forEach((layer) => {
            if (layer.type === "ai" && bgVideo.readyState >= 2) {
              offscreenCtx.globalCompositeOperation = "source-over";
              offscreenCtx.drawImage(
                bgVideo,
                0,
                0,
                bgVideo.videoWidth,
                bgVideo.videoHeight,
                layer.x,
                layer.y,
                layer.width,
                layer.height
              );
              
              if (
                !tempHiddenSelectionRef.current &&
                layer.draggable &&
                selectedLayerRef.current?.id === layer.id
              ) {
                offscreenCtx.strokeStyle = "#4CAF50";
                offscreenCtx.lineWidth = 2;
                offscreenCtx.strokeRect(layer.x, layer.y, layer.width, layer.height);

                const handleSize = 12;
                offscreenCtx.fillStyle = "#4CAF50";
                
                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize
                );
              }
            } else if (layer.type === "user") {
              const isMe = layer.id === myUserId;
              const videoEl = isMe ? bgRemovalCanvas : participantVideoRefs.current[layer.id];

              if (videoEl && (
                (videoEl instanceof HTMLCanvasElement) ||
                (videoEl.readyState >= 2 && videoEl.srcObject)
              )) {
                offscreenCtx.save();
                offscreenCtx.translate(layer.x + layer.width, layer.y);
                offscreenCtx.scale(-1, 1);
                offscreenCtx.globalCompositeOperation = "source-over";
                
                if (isMe) {
                  offscreenCtx.drawImage(
                    videoEl,
                    0,
                    0,
                    videoEl.width,
                    videoEl.height,
                    0,
                    0,
                    layer.width,
                    layer.height
                  );
                } else {
                  if (!peerProcessingCanvasRef.current) {
                    peerProcessingCanvasRef.current = document.createElement('canvas');
                  }
                  const pCanvas = peerProcessingCanvasRef.current;
                  pCanvas.width = 320;
                  pCanvas.height = 240;
                  const pCtx = pCanvas.getContext('2d', { willReadFrequently: true });
                  if (pCtx && videoEl instanceof HTMLVideoElement) {
                    pCtx.drawImage(videoEl, 0, 0, pCanvas.width, pCanvas.height);
                    applyChromaKeyRemoval(pCtx, pCanvas.width, pCanvas.height);
                    offscreenCtx.drawImage(pCanvas, 0, 0, layer.width, layer.height);
                  }
                }
                
                offscreenCtx.restore();
              }

              if (
                !tempHiddenSelectionRef.current &&
                layer.draggable &&
                selectedLayerRef.current?.id === layer.id
              ) {
                offscreenCtx.strokeStyle = "#4CAF50";
                offscreenCtx.lineWidth = 2;
                offscreenCtx.strokeRect(layer.x, layer.y, layer.width, layer.height);

                const handleSize = 12;
                offscreenCtx.fillStyle = "#4CAF50";

                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize
                );
                offscreenCtx.fillRect(
                  layer.x + layer.width - handleSize / 2,
                  layer.y + layer.height - handleSize / 2,
                  handleSize,
                  handleSize
                );
              }
            }
          });

          // ✅ offscreen을 메인 위에 합성
          ctx.globalCompositeOperation = "source-over";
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
  }, [isActive, isBgRemovalReady, compositionConfig, isCapturing, myUserId, peers, bgRemovalProcessFrame, background]);

  // Countdown logic
  useEffect(() => {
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

          tempHiddenSelectionRef.current = true;

          if (onCompleteRef.current) {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                if (onCompleteRef.current) {
                  onCompleteRef.current();
                }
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

  // Initialization
  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      if (!isMounted) return;

      await startCamera();

      if (!isMounted) return;

      const idleVideo = idleVideoRef.current;
      const poseVideo = poseVideoRef.current;
      if (!idleVideo || !poseVideo) return;

      idleVideo.crossOrigin = "anonymous";
      idleVideo.src = videoUrls.idleVideoUrl;
      idleVideo.loop = true;
      idleVideo.muted = true;
      idleVideo.preload = "auto";
      idleVideo.playsInline = true;

      poseVideo.crossOrigin = "anonymous";
      poseVideo.src = videoUrls.poseVideoUrl;
      poseVideo.loop = true;
      poseVideo.muted = true;
      poseVideo.preload = "auto";
      poseVideo.playsInline = true;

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

      try {
        await idleVideo.play();
      } catch (playErr) {
        if ((playErr as Error).name !== "AbortError") {
          console.error("[CompositionCanvas] 배경 영상 재생 오류:", playErr);
        }
      }

      if (!isMounted) return;

      setIsActive(true);

      if (outputCanvasRef.current && onCanvasReady) {
        onCanvasReady(outputCanvasRef.current);
      }
    };

    init();

    return () => {
      isMounted = false;
      setIsActive(false);
      streamRegisteredRef.current = false;
    };
  }, [videoUrls.idleVideoUrl, videoUrls.poseVideoUrl, onCanvasReady]);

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
    if (hoverLayer) return "grab";
    return "default";
  };

  return (
    <div className={`relative ${className}`}>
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

      {countdown.isActive && countdownValue > 0 && (
        <div className="absolute top-10 right-10 flex items-center justify-center pointer-events-none z-20">
          <div className="relative">
            <div className="absolute inset-0 bg-black/40 rounded-full blur-xl"></div>
            <div className="relative text-8xl font-bold text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.5)] animate-pulse">
              {countdownValue}
            </div>
          </div>
        </div>
      )}

      <div className="absolute top-4 right-4 px-3 py-1.5 bg-black/70 text-white text-sm font-mono rounded">
        {fps} FPS
      </div>

      {!isBgRemovalReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p>AI 초기화 중...</p>
          </div>
        </div>
      )}

      <div className="hidden">
        <video ref={idleVideoRef} playsInline muted loop preload="auto" crossOrigin="anonymous" />
        <video ref={poseVideoRef} playsInline muted loop preload="auto" crossOrigin="anonymous" />
        <video ref={userVideoRef} playsInline muted autoPlay />
        <canvas ref={inputCanvasRef} />
        <canvas ref={maskCanvasRef} />
        <canvas ref={bgRemovalOutputRef} />
      </div>
    </div>
  );
}

export default CompositionCanvas;