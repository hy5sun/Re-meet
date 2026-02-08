import React from 'react';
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
import { RotateCcw } from 'lucide-react'; // 아이콘 변경

interface LayerManagerProps {
  onResetLayer?: (layerId: string) => void;
}

export const LayerManager: React.FC<LayerManagerProps> = ({ onResetLayer }) => {
  const { layers: rawLayers, setLayers } = usePhotoBoothStore();
  const updateLayers = useWebRTCStore((state) => state.updateLayers);
  const isHost = useRoomStore((state) => state.isHost);
  const myUserId = useAuthStore((state) => state.user?.id);

  // id가 없는 레이어 필터링
  const layers = rawLayers.filter((layer) => layer.id);

  const onDragEnd = (result: DropResult) => {
    if (!isHost() || !result.destination) return;

    const currentLayers = usePhotoBoothStore.getState().layers;
    const newLayers = Array.from(currentLayers);
    const [reorderedItem] = newLayers.splice(result.source.index, 1);
    newLayers.splice(result.destination.index, 0, reorderedItem);

    const layersWithZIndex = newLayers.map((layer, idx) => ({
      ...layer,
      zIndex: idx + 1,
    }));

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
    
    updateLayers(layerInfos);
    setLayers(layersWithZIndex);
  };

  const canResetLayer = (layerId: string): boolean => {
    if (layerId === myUserId) return true;
    if ((layerId === 'ai-background' || layerId === 'ai-companion' || layerId === 'ai-video') && isHost()) {
      return true;
    }
    return false;
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="w-full flex flex-col md:flex-row items-center gap-6 overflow-hidden">
        {/* 타이틀 영역 */}
        <div className="shrink-0 text-center md:text-left">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 justify-center md:justify-start">
            <span className="w-2 h-6 bg-sky-500 rounded-full" />
            레이어 순서
          </h2>
          <p className="text-xs font-medium text-slate-400 mt-1">
            {isHost() ? '드래그하여 겹침 순서 변경' : '방장만 순서 변경 가능'}
          </p>
        </div>

        {/* 스크롤 가능한 레이어 리스트 */}
        <div className="flex-1 w-full overflow-x-auto pb-2 scrollbar-hide">
          <Droppable droppableId="layers" direction="horizontal">
            {(provided) => (
              <ul
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="flex flex-row items-center gap-3 min-h-[70px]"
              >
                {layers.map((layer, index) => (
                  <Draggable
                    key={layer.id}
                    draggableId={layer.id}
                    index={index}
                    isDragDisabled={!isHost()}
                  >
                    {(provided, snapshot) => (
                      <li
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        className={`
                          group relative flex items-center gap-3 pl-4 pr-1 py-1 bg-white rounded-2xl transition-all duration-200
                          ${snapshot.isDragging ? 'shadow-2xl scale-105 z-50 border-sky-200' : 'shadow-sm border border-slate-100'}
                          ${isHost() ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}
                        `}
                      >
                        <span className="text-xs font-black text-sky-500/50 w-4">{index + 1}</span>
                        <span className="text-sm font-semibold text-slate-700 whitespace-nowrap pr-2">
                          {layer.id === myUserId ? `${layer.name} (나)` : layer.name}
                        </span>

                        {/* 초기화 버튼 */}
                        {canResetLayer(layer.id) && onResetLayer && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResetLayer(layer.id);
                            }}
                            className="p-2 bg-slate-50 hover:bg-sky-500 text-slate-400 hover:text-white rounded-xl transition-all duration-200"
                            title="위치 초기화"
                          >
                            <RotateCcw size={16} />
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
    </DragDropContext>
  );
};