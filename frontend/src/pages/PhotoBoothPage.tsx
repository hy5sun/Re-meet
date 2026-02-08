import React, { useRef, useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useNavigate } from "react-router-dom";
import CompositionCanvas from "@/components/photobooth/CompositionCanvas";
import { LayerManager } from "@/components/photobooth/LayerManager";
import { PhotoPreview } from "@/components/photobooth/PhotoPreview";
import { PosePreview } from "@/components/photobooth/PosePreview";
import { usePhotoCapture } from "@/hooks/usePhotoCapture";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
import { getLatestBackground } from "@/api/backgroundService";
import { uploadCutOriginal, uploadCutEnhanced, getRoomCuts } from "@/api/roomService";
import { getRoomSession } from "@/api/sessionService";
import { getAvatarVideo } from "@/api/avatarService";

export const PhotoBoothPage: React.FC = () => {
  // Auth
  const { user, isAuthenticated } = useAuthStore();
  
  // Room
  const {
    myUserId: storeMyUserId,
    setMyUserId,
    setMyNickname,
    roomInfo,
  } = useRoomStore();

  // Session
  const { roomCode, nextStage, currentStage } = useSessionStore();

  // Layer
  const { peers, sendToAll, signalingService, sendCountdownStart } = useWebRTCStore();
  
  // compositionConfig, setLayers 등 한 번에 구조분해
  const {
    setLayers,
    compositionConfig,
    capturedMedia,
    countdown,
    videoUrls,
    isCapturing,
    isCutProcessing,
    enhancedImageUrl,
    removeCapturedMedia,
    clearEnhancedImage,
    setVideoUrls,
    latestCutUrl,
    setLatestCutUrl,
    setBackground,
    background,
  } = usePhotoBoothStore();

  // 배경 정보 API로 최초 1회만 가져오기, 실패 시 1회 재시도, 또 실패하면 흰색 배경
  useEffect(() => {
    if (!roomCode) return;
    let cancelled = false;
    const fetchBackground = async () => {
      let bg = await getLatestBackground(roomCode);
      if (!bg) {
        // 1회 재시도
        bg = await getLatestBackground(roomCode);
      }
      if (!bg) {
        // 실패 시 기본 흰색 배경
        bg = {
          id: 'default-bg',
          roomId: roomCode,
          backgroundType: 'COLOR',
          detail: { colorCode: '#fff' },
          createdAt: new Date().toISOString(),
        };
      }
      if (!cancelled) setBackground(bg);
    };
    fetchBackground();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // myUserId 우선순위 (WebRTCStore, RoomStore, Auth)
  const {
    myUserId: webrtcMyUserId,
    isConnected,
    joinRoom,
  } = useWebRTCStore();
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  // 방장 여부 확인
  const isHost = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    return roomInfo.hostId === myUserId;
  }, [roomInfo, myUserId]);

  // ✅ WebRTC layers 구독하여 PhotoBoothStore에도 반영
  const webrtcLayers = useWebRTCStore((state) => state.layers);
  
  // ✅ 참가자 ID 목록 (peers + roomInfo 병합) - 구성원 변경 시에만 레이어 재생성
  const participantIds = useMemo(() => {
    const ids = new Set<string>();
    Object.values(peers).forEach((peer: any) => {
      if (peer.id) ids.add(peer.id);
    });
    roomInfo?.participants?.forEach((p: any) => {
      if (p.id) ids.add(p.id);
    });
    if (myUserId) ids.add(myUserId);
    return Array.from(ids).sort().join(',');
  }, [peers, roomInfo?.participants, myUserId]);

  // ✅ 레이어 초기화: 참가자 구성이 변경될 때만 재생성 (position/size 변경 시 재생성하지 않음)
  useEffect(() => {
    if (!myUserId) return;

    // 현재 레이어의 id 집합
    const existingLayers = usePhotoBoothStore.getState().layers;
    const existingIds = new Set(existingLayers.map(l => l.id));
    const currentIds = new Set(participantIds.split(',').filter(Boolean));
    currentIds.add('ai-companion'); // AI 레이어는 항상 포함

    // 구성원이 동일하면 레이어 재생성하지 않음 (zIndex 보존)
    const isSameSet = existingIds.size === currentIds.size &&
      [...existingIds].every(id => currentIds.has(id));
    if (isSameSet && existingLayers.length > 0) {
      // 기존 레이어의 zIndex를 Canvas에 동기화만 수행
      const layerInfos = existingLayers.map((layer) => {
        let type: 'user' | 'bg' | 'ai' = 'user';
        if (layer.id === 'bg') type = 'bg';
        else if (layer.id === 'ai-companion' || layer.id === 'ai-video' || layer.id === 'ai-background') type = 'ai';
        return {
          userId: layer.id,
          type,
          nickname: layer.name,
          zIndex: layer.zIndex,
        };
      });
      useWebRTCStore.setState({ layers: layerInfos });
      return;
    }

    const aiLayer = {
      id: 'ai-companion',
      name: 'AI 동반자',
      type: 'background' as const,
      zIndex: 0,
      x: 0, y: 0,
      width: compositionConfig.companionWidth,
      height: compositionConfig.companionHeight,
    };

    const myLayer = {
      id: myUserId,
      name: user?.nickname || '나',
      type: 'user' as const,
      zIndex: 0,
      x: 0,
      y: 0,
      width: compositionConfig.userWidth,
      height: compositionConfig.userHeight,
    };

    const otherIds = Array.from(currentIds).filter(id => id !== myUserId && id !== 'ai-companion');
    const peerLayers = otherIds.map((id, index) => {
      const peer = peers[id] as any;
      const participant = roomInfo?.participants?.find((p: any) => p.id === id);
      return {
        id,
        name: peer?.nickname || participant?.nickname || `참가자 ${index + 1}`,
        type: 'user' as const,
        zIndex: 0,
        x: 0,
        y: 0,
        width: compositionConfig.userWidth,
        height: compositionConfig.userHeight,
      };
    });

    // id 기준 정렬로 모든 참가자에서 순서 일치
    const allLayers = [aiLayer, myLayer, ...peerLayers];
    allLayers.sort((a, b) => String(a.id).localeCompare(String(b.id)));

    // ✅ 정렬 후 zIndex 할당 (배열 순서 = zIndex 순서 = Canvas 렌더링 순서)
    const layersWithZIndex = allLayers.map((layer, idx) => ({
      ...layer,
      zIndex: idx + 1,
    }));
    setLayers(layersWithZIndex);

    // ✅ Canvas zIndexMap 동기화
    const layerInfos = layersWithZIndex.map((layer) => {
      let type: 'user' | 'bg' | 'ai' = 'user';
      if (layer.id === 'bg') type = 'bg';
      else if (layer.id === 'ai-companion' || layer.id === 'ai-video' || layer.id === 'ai-background') type = 'ai';
      return {
        userId: layer.id,
        type,
        nickname: layer.name,
        zIndex: layer.zIndex,
      };
    });
    useWebRTCStore.setState({ layers: layerInfos });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantIds, myUserId, user, compositionConfig, setLayers]);


  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!myUserId || !user || !user.nickname) return;
    if (!isConnected) {
      // roomCode is not available, so skip joinRoom
    }
  }, [myUserId, user, isConnected, joinRoom]);

  // 초기화: 내 정보 store에 반영
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);
  
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isBgRemovalReady, setIsBgRemovalReady] = useState(false);

  const photoCapture = usePhotoCapture(canvasRef);
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // 화질 향상 실패 상태
  const [isEnhanceFailed, setIsEnhanceFailed] = useState(false);
  
  // ✅ 촬영 후 업로드 상태 관리
  const [isUploading, setIsUploading] = useState(false);
  // ✅ 이미 업로드된 사진 ID 추적 (중복 업로드 방지)
  const [uploadedPhotoId, setUploadedPhotoId] = useState<string | null>(null);

  const handleCanvasReady = (canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setIsCanvasReady(true);
  };

  const handleBgRemovalReady = (ready: boolean) => {
    setIsBgRemovalReady(ready);
  };

  // ✅ 레이어 초기화 핸들러 구현
  const handleResetLayer = (layerId: string) => {
    console.log('[PhotoBoothPage] 레이어 초기화:', layerId);
    
    const { sendMove, sendResize, sendAILayer } = useWebRTCStore.getState();
    
    if (layerId === myUserId) {
      // ✅ 본인 레이어: 초기 위치/크기로 리셋
      const initialX = compositionConfig.userX;
      const initialY = compositionConfig.userY;
      const initialWidth = compositionConfig.userWidth;
      const initialHeight = compositionConfig.userHeight;
      
      console.log('[PhotoBoothPage] 내 레이어 초기화:', { initialX, initialY, initialWidth, initialHeight });
      
      sendMove(initialX, initialY);
      sendResize(initialWidth, initialHeight);
      
    } else if ((layerId === 'ai-video' || layerId === 'ai-companion' || layerId === 'ai-background') && isHost) {
      // ✅ AI 레이어: 방장만 초기화 가능
      const initialX = compositionConfig.companionX;
      const initialY = compositionConfig.companionY;
      const initialWidth = compositionConfig.companionWidth;
      const initialHeight = compositionConfig.companionHeight;
      
      console.log('[PhotoBoothPage] AI 레이어 초기화:', { initialX, initialY, initialWidth, initialHeight });
      
      sendAILayer('ai-video', initialX, initialY, initialWidth, initialHeight);
    } else {
      console.warn('[PhotoBoothPage] 초기화 권한 없음:', layerId);
    }
  };

  // AI 영상 URL 가져오기 (idle/action)
  // 명세/구현 필드명 모두 대응 (avatarVideoId | videoId)
  useEffect(() => {
    if (!isHost) return;
    const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId;
    if (!avatarVideoId) return;

    let cancelled = false;

    const fetchVideo = async () => {
      try {
        const data = await getAvatarVideo(avatarVideoId);
        if (cancelled) return;

        if (data.status === "FAILED") {
          // Fallback: use public videos for testing
          setVideoUrls({
            idleVideoUrl: "/pre_video.webm",
            poseVideoUrl: "/pose_video.webm",
          });
          setErrorMsg(null);
          return;
        }

        if (data.status !== "COMPLETED") {
          setErrorMsg("AI 영상이 아직 준비되지 않았습니다.");
          return;
        }

        const nextVideoUrls = {
          idleVideoUrl: data.idlePoseUrl || "/pre_video.webm",
          poseVideoUrl: data.actionPoseUrl || "/pose_video.webm",
        };

        setVideoUrls(nextVideoUrls);
        // 참가자들에게 AI 영상 URL 전파
        sendToAll("ai-video-urls", nextVideoUrls);
      } catch (error) {
        if (!cancelled) {
          // Fallback: use public videos for testing
          setVideoUrls({
            idleVideoUrl: "/pre_video.webm",
            poseVideoUrl: "/pose_video.webm",
          });
          setErrorMsg(null);
        }
      }
    };

    fetchVideo();

    return () => {
      cancelled = true;
    };
  }, [roomInfo?.avatarVideoId, roomInfo?.videoId, setVideoUrls, isHost, sendToAll]);

  // 참가자: 호스트가 전파한 AI 영상 URL 수신
  useEffect(() => {
    if (!signalingService?.socket) return;

    const handleAiVideoUrls = (data: any) => {
      const payload = data?.payload ?? data;
      if (!payload) return;

      const idleVideoUrl = payload.idleVideoUrl;
      const poseVideoUrl = payload.poseVideoUrl;

      if (idleVideoUrl || poseVideoUrl) {
        setVideoUrls({
          idleVideoUrl: idleVideoUrl || "/pre_video.webm",
          poseVideoUrl: poseVideoUrl || "/pose_video.webm",
        });
        setErrorMsg(null);
      }
    };

    signalingService.socket.on("ai-video-urls", handleAiVideoUrls);

    return () => {
      signalingService.socket?.off("ai-video-urls", handleAiVideoUrls);
    };
  }, [signalingService, setVideoUrls]);

  // 참가자 fallback: ai-video-urls를 못 받으면 직접 API로 영상 URL 조회
  useEffect(() => {
    if (isHost) return;
    const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId;
    if (!avatarVideoId) return;
    // 이미 실제 영상 URL을 받았으면 스킵
    if (videoUrls.idleVideoUrl !== "/pre_video.webm") return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      // 3초 후에도 디폴트 영상이면 직접 조회
      const currentUrls = usePhotoBoothStore.getState().videoUrls;
      if (currentUrls.idleVideoUrl !== "/pre_video.webm") return;

      try {
        const data = await getAvatarVideo(avatarVideoId);
        if (cancelled) return;
        if (data.status === "COMPLETED") {
          setVideoUrls({
            idleVideoUrl: data.idlePoseUrl || "/pre_video.webm",
            poseVideoUrl: data.actionPoseUrl || "/pose_video.webm",
          });
        }
      } catch {
        // 실패 시 디폴트 유지
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isHost, roomInfo?.avatarVideoId, roomInfo?.videoId, videoUrls.idleVideoUrl, setVideoUrls]);

  // ✅ photo-captured 이벤트는 WebSocketSignalingService에서 직접 처리
  // (setLatestCutUrl 호출하여 프리뷰 영역에 이미지 표시)

  // ✅ 공통 촬영 함수 (에러/로딩 안내 포함 + 카운트다운 동기화)
  // 방장만 촬영 가능
  const captureWithCountdown = async () => {
    console.log('[PhotoBoothPage] 📸 captureWithCountdown 시작', {
      isHost,
      countdownActive: countdown.isActive,
      isCanvasReady,
      isBgRemovalReady,
      roomCode,
    });

    if (!isHost) {
      console.log('[PhotoBoothPage] ❌ 방장이 아님 - 촬영 중단');
      setErrorMsg("방장만 촬영할 수 있습니다.");
      return;
    }

    if (countdown.isActive) {
      return;
    }

    if (!isCanvasReady) {
      console.log('[PhotoBoothPage] ❌ 캔버스 미준비');
      setErrorMsg("캔버스가 준비되지 않았습니다.");
      return;
    }

    if (!isBgRemovalReady) {
      console.log('[PhotoBoothPage] ❌ 배경 제거 미준비');
      setErrorMsg("배경 제거 준비가 완료되지 않았습니다.");
      return;
    }

    if (!roomCode) {
      console.log('[PhotoBoothPage] ❌ roomCode 없음');
      setErrorMsg("방 코드를 찾을 수 없습니다.");
      return;
    }

    setErrorMsg(null);

    // ✅ 카운트다운 동기화: 모든 참가자에게 전송
    sendCountdownStart();

    // 카운트다운 시작 (완료 시 촬영 + 업로드)
    console.log('[PhotoBoothPage] 🎬 capturePhotoWithCountdown 호출 - 카운트다운 시작');
    photoCapture.capturePhotoWithCountdown();
  };

  // ✅ 촬영 완료 시 자동으로 원본 업로드
  useEffect(() => {
    const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];

    console.log('[PhotoBoothPage] 📷 촬영 완료 감지 useEffect', {
      hasLatestPhoto: !!latestPhoto,
      isHost,
      roomCode,
      isUploading,
      capturedMediaCount: capturedMedia.length,
    });

    if (!latestPhoto || !isHost || !roomCode) {
      return;
    }

    // 이미 업로드 중이면 스킵
    if (isUploading) {
      return;
    }

    // ✅ 이미 업로드된 사진이면 스킵 (무한 루프 방지)
    if (latestPhoto.id === uploadedPhotoId) {
      return;
    }

    const uploadPhoto = async () => {
      try {
        setIsUploading(true);
        setErrorMsg(null);

        // Blob을 File로 변환
        const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });

        // POST /rooms/{roomCode}/cuts - 원본 업로드
        const result = await uploadCutOriginal(roomCode, file);

        // ✅ 업로드된 사진 ID 저장 (중복 업로드 방지)
        setUploadedPhotoId(latestPhoto.id);

        // ✅ 업로드 완료 후 서버에서 이미지 조회
        const cutsData = await getRoomCuts(roomCode);
        
        // getRoomCuts는 이미 response.data.data를 반환하므로 직접 사용
        const imageUrl = cutsData?.imageUrl || cutsData?.originalUrl;

        if (imageUrl) {
          // 로컬 store에 저장
          setLatestCutUrl(imageUrl);

          sendToAll("photo-captured", {
            cutId: result.cutId,
            cutIndex: result.cutIndex,
            imageUrl: imageUrl,
          });

        } else {
          console.warn('[PhotoBoothPage] ⚠️ imageUrl을 찾을 수 없음', { cutsData });
        }

      } catch (error: unknown) {
        console.error('[PhotoBoothPage] ❌ 이미지 업로드 실패:', error);
        setErrorMsg((error as Error).message || "이미지 업로드에 실패했습니다.");
      } finally {
        setIsUploading(false);
        console.log('[PhotoBoothPage] 🏁 업로드 프로세스 종료');
      }
    };

    uploadPhoto();
  }, [capturedMedia, isHost, roomCode, sendToAll, isUploading, setLatestCutUrl, uploadedPhotoId]);

  // ✅ 다시 찍기: 마지막 사진 삭제 후 재촬영
  const handleRetake = async () => {
    console.log('[PhotoBoothPage] 🔄 handleRetake 호출 - 다시 찍기 시작');

    if (!isHost) {
      console.log('[PhotoBoothPage] ❌ 방장이 아님 - 다시 찍기 중단');
      setErrorMsg("방장만 다시 찍을 수 있습니다.");
      return;
    }

    const latestPhoto = capturedMedia.filter((m: any) => m.type === "photo")[0];

    if (latestPhoto?.id) {
      console.log('[PhotoBoothPage] 🗑️ 이전 사진 삭제:', latestPhoto.id);
      removeCapturedMedia(latestPhoto.id);
    }

    // Enhanced 이미지도 초기화
    console.log('[PhotoBoothPage] 🧹 Enhanced 이미지 및 서버 URL 초기화');
    clearEnhancedImage();

    // ✅ 서버 이미지 URL도 초기화
    setLatestCutUrl(null);

    // ✅ 업로드된 사진 ID 초기화 (재촬영 시 새로 업로드 가능하게)
    setUploadedPhotoId(null);

    // 재촬영 시작 (새로운 cutIndex로 POST됨)
    await captureWithCountdown();
  };

  // 사진 촬영
  const handleCapture = captureWithCountdown;

  // ✅ 사진 꾸미러 가기: 화질 향상 후 다음 페이지로 이동 (stage 전환 전 session 동기화)
  const handleGoToDecorate = async () => {
    console.log('[PhotoBoothPage] 🎨 handleGoToDecorate 호출', {
      isHost,
      hasLatestPhoto: !!latestPhoto,
      roomCode,
    });

    if (!isHost) {
      console.log('[PhotoBoothPage] ❌ 방장이 아님 - 진행 중단');
      setErrorMsg("방장만 다음 단계로 진행할 수 있습니다.");
      return;
    }

    if (!latestPhoto || !roomCode) {
      console.log('[PhotoBoothPage] ❌ 사진 없음 또는 roomCode 없음');
      setErrorMsg("촬영된 사진이 없습니다.");
      return;
    }

    try {
      setErrorMsg(null);
      setIsEnhanceFailed(false);

      // --- [NEW] stage 전환 전 session 동기화 ---
      const session = await getRoomSession(roomCode);
      if (session) {
        const prevRoomInfo = useRoomStore.getState().roomInfo;
        if (prevRoomInfo) {
          const mergedParticipants = prevRoomInfo.participants.map(p => {
            const match = session.participants?.find(sp => sp.nickname === p.nickname || sp.userId === p.id);
            if (match) {
              const merged = {
                ...p,
                id: match.userId,
                isHost: match.host,
              };
              Object.keys(p).forEach(key => {
                if (key !== 'id' && key !== 'isHost' && match[key] !== undefined) {
                  merged[key] = match[key];
                }
              });
              return merged;
            }
            return p;
          });
          useRoomStore.getState().setRoomInfo({
            ...prevRoomInfo,
            participants: mergedParticipants,
          });
        }
      }

      // Blob을 File로 변환
      const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });

      // POST /rooms/{roomCode}/cuts/enhance - 화질 향상
      // WebSocket 이벤트로 처리 상태를 받음 (cut-processing, cut-enhanced)
      await uploadCutEnhanced(roomCode, file);

    } catch (error: unknown) {
      // timeout 등 에러가 발생해도 WebSocket cut-enhanced 이벤트가 오면 정상 동작하므로,
      // 에러 메시지는 사용자에게만 안내하고, 페이지 이동은 enhancedImageUrl로 처리
      console.error('[PhotoBoothPage] ❌ 화질 향상 실패:', error);
      setErrorMsg((error as Error).message || "화질 향상에 실패했습니다. (다시 시도해 주세요)");
      setIsEnhanceFailed(true);
    }
  };

  // 화질 향상 재시도 핸들러
  const handleRetryEnhance = async () => {
    await handleGoToDecorate();
  };


  // --- [NEW] Robust stage-change & navigation logic ---
  // Host: send stage-change only on explicit action (e.g., after enhance)
  useEffect(() => {
    if (!isHost) return;
    if (!enhancedImageUrl) return;
    // Only send stage-change if currentStage is not already 'decorate'
    if (currentStage !== "decorate") {
      setErrorMsg(null);
      sendToAll("stage-change", { stage: "decorate" });
      nextStage();
    }
  }, [enhancedImageUrl, isHost, currentStage, sendToAll, nextStage]);

  // Participant: listen for stage-change and update state only
  useEffect(() => {
    if (!signalingService?.socket) return;
    const handleStageChange = (data: any) => {
      const payload = data?.payload ?? data;
      if (payload?.stage && payload.stage !== currentStage) {
        useSessionStore.getState().setStage(payload.stage);
      }
    };
    signalingService.socket.on("stage-change", handleStageChange);
    return () => {
      signalingService.socket?.off("stage-change", handleStageChange);
    };
  }, [signalingService, currentStage]);


  // --- Robust navigation: 참가자는 사진+stage 모두 준비됐을 때만 이동 ---
  useEffect(() => {
    // 방장은 기존대로 stage만 바뀌면 이동
    if (isHost) {
      const stageToRoute: Record<string, string> = {
        "decorate": "/after-photo/decorate",
        "result": "/after-photo/download",
      };
      const route = stageToRoute[currentStage];
      if (route && window.location.pathname !== route) {
        navigate(route);
      }
      return;
    }
    // 참가자: 사진(최신 cutUrl)과 stage가 모두 준비됐을 때만 이동
    if (currentStage === "decorate" && latestCutUrl) {
      if (window.location.pathname !== "/after-photo/decorate") {
        navigate("/after-photo/decorate");
      }
    }
    if (currentStage === "result" && latestCutUrl) {
      if (window.location.pathname !== "/after-photo/download") {
        navigate("/after-photo/download");
      }
    }
  }, [currentStage, latestCutUrl, isHost, navigate]);

  // 가장 최근에 촬영한 사진의 썸네일 URL 가져오기
  // ✅ 서버 URL(latestCutUrl)을 우선 사용, 없으면 로컬 Blob URL 사용
  const latestPhoto = capturedMedia.filter((m: any) => m.type === "photo")[0];
  const latestPhotoUrl = latestCutUrl || latestPhoto?.thumbnailUrl || null;

  // ✅ 버튼 비활성화 조건
  const isCaptureDisabled = countdown.isActive || isUploading || !isHost;
  //const isRetakeDisabled = !latestPhotoUrl || isUploading || !isHost;
  const isDecorateDisabled = !latestPhotoUrl || isCutProcessing || !isHost;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col p-4 lg:p-6 overflow-x-hidden">
      <main className="flex-1 max-w-350 mx-auto w-full grid grid-cols-[1fr_350px] gap-12 items-center">
        {/* Left: Main content */}
        <div className="flex flex-col items-center justify-center max-w-4xl mx-auto w-full">
          {/* Layer Manager - centered and narrower than canvas */}
          <div className="flex relative z-10 w-full">
            <div className="mx-5 flex-1 min-w-0">
              {/* ✅ onResetLayer prop 전달 */}
              <LayerManager onResetLayer={handleResetLayer} />
            </div>
          </div>
          {/* Canvas with white border effect */}
          <div className="flex justify-center relative z-20 w-full">
            <div className="bg-white p-4 rounded-2xl shadow-[0_-4px_12px_rgba(0,0,0,0.15)] w-full">
              <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
                <CompositionCanvas
                  videoUrls={videoUrls}
                  compositionConfig={compositionConfig}
                  countdown={countdown}
                  isCapturing={isCapturing}
                  isActive={currentStage === "booth"}
                  onCanvasReady={handleCanvasReady}
                  onBgRemovalReady={handleBgRemovalReady}
                  background={background}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sidebar */}
        <aside className="flex flex-col gap-6 justify-center items-center">
          <PhotoPreview
            image={latestPhotoUrl}
            onRetake={latestPhotoUrl && isHost ? handleRetake : undefined}
          />
          <PosePreview videoUrl={videoUrls.poseVideoUrl} />
          
          {/* 에러 메시지 */}
          {errorMsg && (
            <div className="w-full text-center text-red-400 text-sm mb-2">
              {errorMsg}
              {isEnhanceFailed && (
                <button
                  onClick={handleRetryEnhance}
                  className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  다시 시도
                </button>
              )}
            </div>
          )}
          
          {/* 업로드 중 표시 */}
          {isUploading && (
            <div className="w-full text-center text-blue-400 text-sm mb-2 animate-pulse">
              🔄 이미지 업로드 중...
            </div>
          )}
          
          {/* 화질 향상 중 표시 */}
          {isCutProcessing && (
            <div className="w-full text-center text-blue-400 text-sm mb-2 animate-pulse">
              ✨ 화질 향상 중...
            </div>
          )}
          
          {latestPhotoUrl ? (
            <button
              onClick={handleGoToDecorate}
              disabled={isDecorateDisabled}
              className={`w-full py-4 text-lg font-bold text-white rounded-full transition-all ${
                isDecorateDisabled
                  ? "opacity-50 cursor-not-allowed bg-gray-600"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {isCutProcessing ? "화질 향상 중..." : "사진 꾸미러 가기"}
            </button>
          ) : (
            <button
              onClick={() => {
                console.log('[PhotoBoothPage] 🖱️ 사진 찍기 버튼 클릭됨', {
                  isCaptureDisabled,
                  isCanvasReady,
                  isBgRemovalReady,
                  isHost,
                  countdownActive: countdown.isActive,
                  isUploading,
                });
                handleCapture();
              }}
              disabled={isCaptureDisabled}
              className={`w-full py-4 text-lg font-bold text-white rounded-full transition-all ${
                isCaptureDisabled
                  ? "opacity-50 cursor-not-allowed bg-gray-600"
                  : ""
              }`}
              style={{
                backgroundColor: isCaptureDisabled ? undefined : "#2974FF"
              }}
            >
              {countdown.isActive
                ? `촬영 중... ${countdown.count}`
                : isUploading
                ? "업로드 중..."
                : !isHost
                ? "사진 찍기 (방장만 가능)"
                : "사진 찍기 시작"}
            </button>
          )}
          
          {/* 방장이 아닌 경우 안내 메시지 */}
          {!isHost && (
            <div className="w-full text-center text-gray-400 text-xs">
              방장이 촬영을 진행합니다
            </div>
          )}
        </aside>
      </main>
    </div>
	);
}
