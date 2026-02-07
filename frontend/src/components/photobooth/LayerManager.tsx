// src/components/photobooth/LayerManager.tsx
import React from 'react';
// 로그 추가
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';
import { useWebRTCStore } from '@/stores/useWebRTCStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { useAuthStore } from '@/stores/useAuthStore';

interface LayerManagerProps {
  onResetLayer?: (layerId: string) => void;
}

export const LayerManager: React.FC<LayerManagerProps> = ({ onResetLayer }) => {
  const { layers: rawLayers, setLayers } = usePhotoBoothStore();
  const updateLayers = useWebRTCStore((state) => state.updateLayers);
  const isHost = useRoomStore((state) => state.isHost);
  console.log('[LayerManager] onResetLayer prop:', onResetLayer);
  
  // ✅ 추가: 현재 사용자 ID 가져오기
  const myUserId = useAuthStore((state) => state.user?.id);

  // id가 없는 레이어 필터링 (draggableId 오류 방지)
  const layers = rawLayers.filter((layer) => layer.id);

  const onDragEnd = (result: DropResult) => {
    // ✅ 방장만 레이어 순서 변경 가능
    if (!isHost() || !result.destination) {
      // 드래그앤드롭 실패 시 로그만 남김
      return;
    }

    // 항상 최신 상태의 layers를 가져옴
    const currentLayers = usePhotoBoothStore.getState().layers;
    const newLayers = Array.from(currentLayers);
    const [reorderedItem] = newLayers.splice(result.source.index, 1);
    newLayers.splice(result.destination.index, 0, reorderedItem);

    // ✅ zIndex 재할당 (배열 인덱스 기반)
    const layersWithZIndex = newLayers.map((layer, idx) => ({
      ...layer,
      zIndex: idx + 1,
    }));

    // Convert Layer[] to LayerInfo[] for signaling
    const layerInfos = layersWithZIndex.map((layer) => {
      let type: 'user' | 'bg' | 'ai' = 'user';
      if (layer.id === 'bg') type = 'bg';
      else if (layer.id === 'ai-background' || layer.id === 'ai-companion' || layer.id === 'ai-video') type = 'ai';
      return {
        userId: layer.id,
        type,
        nickname: layer.name,
        zIndex: layer.zIndex,
      };
    });
    
    // ✅ WebRTC로 먼저 전송 (다른 참가자들에게 전파)
    updateLayers(layerInfos);
    
    // ✅ 로컬 PhotoBoothStore에도 반영
    setLayers(layersWithZIndex);
    
    console.log('[LayerManager] 레이어 순서 변경:', layerInfos);
  };

  // ✅ 초기화 버튼 표시 조건: 본인 레이어 또는 (AI 레이어 && 방장)
  const canResetLayer = (layerId: string): boolean => {
    if (layerId === myUserId) return true; // 본인 레이어
    if ((layerId === 'ai-background' || layerId === 'ai-companion' || layerId === 'ai-video') && isHost()) {
      return true; // AI 레이어는 방장만
    }
    return false;
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="bg-[#F3F5FB] backdrop-blur-sm rounded-t-lg px-4 sm:px-6 lg:px-10 pt-5 pb-3 w-full overflow-hidden">
        <div className="flex flex-row gap-3 sm:gap-5 items-start">
          <div className="shrink-0">
            <h2 className="text-base sm:text-lg font-bold mb-1 sm:mb-2 text-black">레이어</h2>
            <p className="text-xs sm:text-sm text-[#6a6a6a] mb-2 sm:mb-4 whitespace-nowrap">
              {isHost() ? '레이어 순서를 변경하세요' : '방장만 순서를 변경할 수 있습니다'}
            </p>
          </div>
          <div className="pl-3 flex-1 overflow-x-auto overflow-y-hidden scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
            <Droppable droppableId="layers" direction="horizontal">
              {(provided) => (
                <ul
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="gap-2 sm:gap-3 flex flex-row items-center min-h-12 sm:min-h-16 pb-1"
                >
                  {layers.map((layer, index) => (
                    <Draggable
                      key={layer.id}
                      draggableId={layer.id}
                      index={index}
                      isDragDisabled={!isHost()} // ✅ 방장만 드래그 가능
                    >
                      {(provided) => (
                        <li
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`flex items-stretch bg-white rounded-lg shadow-sm shrink-0 overflow-hidden ${
                            isHost() ? 'cursor-move' : 'cursor-default'
                          }`}
                          style={{
                            ...provided.draggableProps.style,
                          }}
                        >
                          <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-4 py-2 sm:py-3 flex-1">
                            <span className="text-lg sm:text-xl font-bold text-black">{index + 1}</span>
                            <span className="text-sm sm:text-base font-medium text-black whitespace-nowrap">{layer.name}</span>
                          </div>
                          
                          {/* ✅ 초기화 버튼: 본인 레이어 또는 (AI 레이어 && 방장)만 표시 */}
                          {canResetLayer(layer.id) && onResetLayer && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onResetLayer(layer.id);
                              }}
                              className="bg-[#2974FF] hover:bg-[#1c5ed8] flex items-center justify-center px-2 sm:px-3 transition-colors"
                              title="초기 위치로"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            </button>
                          )}
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </div>
        </div>
      </div>
    </DragDropContext>
  );
};