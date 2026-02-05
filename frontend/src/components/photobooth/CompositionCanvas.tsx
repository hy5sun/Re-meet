// src/components/photobooth/CompositionCanvas.tsx
import React, { useRef, useState, useEffect } from "react";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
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
}

const CompositionCanvas: React.FC<CompositionCanvasProps> = ({
  className = "",
  videoUrls,
  compositionConfig,
  countdown,
  isCapturing,
  onCanvasReady,
  onBgRemovalReady,
}) => {
  // Store hooks
  const { setLayers } = usePhotoBoothStore();
  const myUserId = useAuthStore((state) => state.user?.id);
  const { peers, sendMove, sendResize, sendAILayer, aiLayer } = useWebRTCStore();
  const isHost = useRoomStore((state) => state.isHost());
  const participants = useRoomStore((state) => state.roomInfo?.participants || []);

  // Video refs
  const idleVideoRef = useRef<HTMLVideoElement>(null);
  const poseVideoRef = useRef<HTMLVideoElement>(null);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const participantVideoRefs = useRef<{ [key: string]: HTMLVideoElement }>({});

  // Canvas refs
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastValidForegroundRef = useRef<HTMLCanvasElement | null>(null);

  // useBackgroundRemoval hook (내 스트림용)
  const {
    isReady: isBgRemovalReady,
    processFrame: bgRemovalProcessFrame,
    outputCanvasRef: bgRemovalOutputRef,
    inputCanvasRef,
    maskCanvasRef,
  } = useBackgroundRemoval();

  // WebRTC 스트림 등록 - 배경 제거 준비 완료 후에만 실행
  const { setMyStream } = useWebRTCStore();
  const streamRegisteredRef = useRef(false);

  useEffect(() => {
    // 배경 제거가 준비되고, 스트림이 아직 등록되지 않았을 때만 실행
    if (isBgRemovalReady && bgRemovalOutputRef.current && !streamRegisteredRef.current) {
      console.log('[CompositionCanvas] Registering processed stream to WebRTC');
      
      // 짧은 지연 후 스트림 등록 (첫 프레임 렌더링 대기)
      const timer = setTimeout(() => {
        if (bgRemovalOutputRef.current) {
          try {
            const processedStream = bgRemovalOutputRef.current.captureStream(30);
            console.log('[CompositionCanvas] Captured stream tracks:', 
              processedStream.getVideoTracks().length);
            
            setMyStream(processedStream);
            streamRegisteredRef.current = true;
            
            console.log('[CompositionCanvas] ✅ Processed stream registered successfully');
          } catch (error) {
            console.error('[CompositionCanvas] Failed to capture/register stream:', error);
          }
        }
      }, 100); // 100ms 지연으로 첫 프레임 렌더링 보장

      return () => clearTimeout(timer);
    }
  }, [isBgRemovalReady, bgRemovalOutputRef, setMyStream]);

  // State
  const [isActive, setIsActive] = useState(false);
  const [fps, setFps] = useState(0);
  const [videoLayers, setVideoLayers] = useState<VideoLayer[]>([]);
  
  // Always generate layers from participants (roomInfo.participants)
  useEffect(() => {
    if (!participants || participants.length === 0 || !myUserId) {
      setVideoLayers([]);
      return;
    }
    
    // My layer first - 본인만 이동 가능
    const userLayer: VideoLayer | null = participants.find(p => p.id === myUserId)
      ? {
          id: myUserId,
          name: '내 스트림',
          type: 'user',
          x: peers[myUserId]?.position?.x ?? compositionConfig.userX,
          y: peers[myUserId]?.position?.y ?? compositionConfig.userY,
          width: peers[myUserId]?.width ?? compositionConfig.userWidth,
          height: peers[myUserId]?.height ?? compositionConfig.userHeight,
          draggable: true, // ✅ 본인만 이동 가능
          zIndex: 1,
        }
      : null;
    
    // Peers (all except me) - 다른 사람 레이어는 이동 불가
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
          draggable: false, // ✅ 다른 사람 레이어는 이동 불가
          zIndex: 2 + idx,
        };
      });
    
    // ✅ AI video - WebRTC Store의 aiLayer 상태 사용 (동기화됨)
    const aiLayerObj: VideoLayer = {
      id: 'ai-video',
      name: 'AI 영상',
      type: 'ai',
      x: aiLayer.x,
      y: aiLayer.y,
      width: aiLayer.width,
      height: aiLayer.height,
      draggable: isHost, // ✅ 호스트만 이동 가능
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
  
  // Keep videoLayersRef in sync with videoLayers state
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
  const shouldReorderRef = useRef(false);
  const tempHiddenSelectionRef = useRef(false);
  const onCompleteRef = useRef(countdown.onComplete);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ✅ Ref 동기화 - 상태가 변경될 때마다 ref 업데이트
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

  // Camera functions
  const startCamera = async () => {
    try {
      console.log("Starting camera...");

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
        await userVideoRef.current.play();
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
            console.log(`[CompositionCanvas] 🔄 Updating video stream for ${layer.id}`, {
              isMyStream: layer.id === myUserId,
              hasVideoTracks: stream.getVideoTracks().length,
              videoTrackEnabled: stream.getVideoTracks()[0]?.enabled,
              videoTrackReadyState: stream.getVideoTracks()[0]?.readyState,
            });
            
            video.srcObject = stream;
            video.play().catch((err) => console.warn("Video play failed:", err));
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
          console.log(`[CompositionCanvas] ✨ Creating new video element for ${layer.id}`, {
            isMyStream: layer.id === myUserId,
            hasVideoTracks: stream.getVideoTracks().length,
            videoTrackEnabled: stream.getVideoTracks()[0]?.enabled,
            videoTrackReadyState: stream.getVideoTracks()[0]?.readyState,
          });
          
          video.srcObject = stream;
          video.play().catch((err) => console.warn("Video play failed:", err));
        } else {
          console.warn(`[CompositionCanvas] ⚠️ No stream available for ${layer.id}`);
        }

        participantVideoRefs.current[layer.id] = video;
      }
    });
  }, [videoLayers, myUserId, peers]);

  // Listen to peer position updates
  useEffect(() => {
    const unsubscribe = useWebRTCStore.subscribe((state) => {
      const peers = state.peers;
      setVideoLayers((prev) =>
        prev.map((layer) => {
          if (layer.type === "user" && peers[layer.id]?.position) {
            const { x, y } = peers[layer.id].position;
            return { ...layer, x, y };
          }
          return layer;
        })
      );
    });
    return () => unsubscribe();
  }, []);

  // peers의 width/height 실시간 동기화
  useEffect(() => {
    setVideoLayers((prev) =>
      prev.map((layer) => {
        if (layer.type === "user" && peers[layer.id]) {
          const peer = peers[layer.id];
          // peer에 width/height가 있으면 반영
          if (typeof peer.width === "number" && typeof peer.height === "number") {
            return {
              ...layer,
              width: peer.width,
              height: peer.height,
            };
          }
        }
        return layer;
      })
    );
  }, [peers]);

  // Background removal ready callback
  useEffect(() => {
    if (onBgRemovalReady) {
      onBgRemovalReady(isBgRemovalReady);
    }
  }, [isBgRemovalReady, onBgRemovalReady]);

  // Pose video control based on capturing state
  useEffect(() => {
    const poseVideo = poseVideoRef.current;
    if (!poseVideo) return;

    if (isCapturing) {
      poseVideo.currentTime = 0;
      poseVideo.play().catch((err) => {
        console.error("[CompositionCanvas] 포즈 영상 재생 오류:", err);
      });
    } else {
      poseVideo.pause();
      poseVideo.currentTime = 0;
    }
  }, [isCapturing]);

  // Mouse position helpers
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
      
      // ✅ draggable이 false면 선택 불가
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

  // Mouse event handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    // 선택된 레이어의 리사이즈 핸들 체크
    if (selectedLayer) {
      const handle = getResizeHandle(selectedLayer, pos.x, pos.y);
      if (handle) {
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

    // 레이어 선택 또는 선택 해제
    const layer = getLayerAtPos(pos.x, pos.y);
    
    if (layer) {
      // ✅ 레이어 클릭 - 선택 및 드래그 시작
      setSelectedLayer(layer);
      setIsDragging(true);
      setDraggedLayer(layer);
      dragOffsetRef.current = {
        x: pos.x - layer.x,
        y: pos.y - layer.y,
      };
      shouldReorderRef.current = true;
    } else {
      // ✅ 외부 클릭 - 선택 해제
      setSelectedLayer(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isActive) return;

    const pos = getCanvasMousePos(e);

    if (resizingLayer && resizeHandle) {
      // ✅ 리사이즈 중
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

            // ✅ 실시간 동기화
            if (layer.id === myUserId) {
              sendMove(newX, newY);
              sendResize(newWidth, newHeight);
            } else if (layer.isAI && isHost) {
              // ✅ AI 레이어 리사이즈 동기화
              sendAILayer(newX, newY, newWidth, newHeight);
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
      // ✅ 드래그 중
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

            // ✅ 실시간 동기화
            if (layer.id === myUserId) {
              sendMove(newX, newY);
            } else if (layer.isAI && isHost) {
              // ✅ AI 레이어 이동 동기화
              sendAILayer(newX, newY, layer.width, layer.height);
            }

            return { ...layer, x: newX, y: newY };
          }
          return layer;
        })
      );
    } else {
      // ✅ Hover 상태 업데이트
      const layer = getLayerAtPos(pos.x, pos.y);
      setHoverLayer(layer);

      if (layer && selectedLayer?.id === layer.id) {
        const handle = getResizeHandle(layer, pos.x, pos.y);
        setHoverHandle(handle);
      } else {
        setHoverHandle(null);
      }
    }
  };

  const handleMouseUp = () => {
    // ✅ 레이어 순서 동기화 (드래그 완료 시)
    if (shouldReorderRef.current && draggedLayer) {
      const newStoreLayersOrder = videoLayersRef.current
        .map((l, idx) => ({
          id: l.id,
          name: l.name,
          type: l.type === 'ai' ? 'background' : 'user',
          x: l.x,
          y: l.y,
          width: l.width,
          height: l.height,
          zIndex: idx + 1,
        })) as any;
      setLayers(newStoreLayersOrder);
      shouldReorderRef.current = false;
    }

    // ✅ 드래그/리사이즈 상태 초기화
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

  // Composition render loop - 배경 제거 처리 및 레이어 합성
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
      alpha: false,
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

    const compositionLoop = () => {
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
        if (userVideo.readyState >= 2 && !isProcessingFrameRef.current) {
          isProcessingFrameRef.current = true;
          bgRemovalProcessFrame(userVideo)
            .then(() => {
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
            })
            .catch((error) => {
              console.error('[CompositionCanvas] Background removal error:', error);
            })
            .finally(() => {
              isProcessingFrameRef.current = false;
            });
        }

        if (bgVideo.readyState >= 2 && offscreenCanvasRef.current) {
          const offscreenCtx = offscreenCanvasRef.current.getContext("2d");
          if (!offscreenCtx) {
            return;
          }

          offscreenCtx.fillStyle = "#F3F5FB";
          offscreenCtx.fillRect(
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
              const videoEl =
                layer.id === myUserId
                  ? bgRemovalCanvas
                  : participantVideoRefs.current[layer.id];

              if (videoEl && (
                (videoEl instanceof HTMLCanvasElement) ||
                (videoEl.readyState >= 2 && videoEl.srcObject)
              )) {
                offscreenCtx.save();
                offscreenCtx.translate(layer.x + layer.width, layer.y);
                offscreenCtx.scale(-1, 1);
                offscreenCtx.globalCompositeOperation = "source-over";
                
                if (videoEl instanceof HTMLCanvasElement) {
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
                  offscreenCtx.drawImage(
                    videoEl,
                    0,
                    0,
                    videoEl.videoWidth,
                    videoEl.videoHeight,
                    0,
                    0,
                    layer.width,
                    layer.height
                  );
                }
                
                offscreenCtx.restore();
              } else if (layer.id !== myUserId) {
                const peerStream = peers[layer.id]?.stream;
                if (!videoEl) {
                  console.warn(`[CompositionCanvas] ⚠️ No video element for peer ${layer.id}`);
                } else if (videoEl.readyState < 2) {
                  console.warn(`[CompositionCanvas] ⚠️ Peer ${layer.id} video not ready`, {
                    readyState: videoEl.readyState,
                    hasStream: !!peerStream,
                    hasTracks: peerStream?.getVideoTracks().length,
                  });
                } else if (!videoEl.srcObject) {
                  console.warn(`[CompositionCanvas] ⚠️ Peer ${layer.id} has no srcObject`);
                }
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

          ctx.clearRect(
            0,
            0,
            compositionConfig.canvasWidth,
            compositionConfig.canvasHeight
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
  }, [isActive, isBgRemovalReady, compositionConfig, isCapturing, myUserId, peers, bgRemovalProcessFrame]);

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
                // ✅ 캡처 완료 후 선택 해제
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

      idleVideo.src = videoUrls.idleVideoUrl;
      idleVideo.loop = true;
      idleVideo.muted = true;
      idleVideo.preload = "auto";
      idleVideo.playsInline = true;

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
        <video ref={idleVideoRef} playsInline muted loop preload="auto" />
        <video ref={poseVideoRef} playsInline muted loop preload="auto" />
        <video ref={userVideoRef} playsInline muted autoPlay />
        <canvas ref={inputCanvasRef} />
        <canvas ref={maskCanvasRef} />
        <canvas ref={bgRemovalOutputRef} />
      </div>
    </div>
  );
}

export default CompositionCanvas;
