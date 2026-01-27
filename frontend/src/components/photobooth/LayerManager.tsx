import React from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';

export const LayerManager: React.FC = () => {
  const { layers, setLayers } = usePhotoBoothStore();

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    const newLayers = Array.from(layers);
    const [reorderedItem] = newLayers.splice(result.source.index, 1);
    newLayers.splice(result.destination.index, 0, reorderedItem);

    setLayers(newLayers);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="bg-[#F3F5FB] items-center backdrop-blur-sm rounded-t-lg p-4 pt-6 flex flex-row">
        <div className="mr-5">
          <h2 className="text-lg font-bold mb-2 text-black">레이어</h2>
          <p className="text-sm text-[#6a6a6a] mb-4">누가 더 앞에 있을지 정해주세요</p>
        </div>
        <Droppable droppableId="layers">   
          {(provided) => (
            <ul {...provided.droppableProps} ref={provided.innerRef} className="space-x-3 flex flex-row">
              {layers.map((layer, index) => (
                <Draggable key={layer.id} draggableId={layer.id} index={index}>
                  {(provided, snapshot) => (
                    <li
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      className="flex items-center justify-between bg-white rounded-lg shadow-md min-w-40 cursor-move"
                      style={{
                        ...provided.draggableProps.style,
                        zIndex: snapshot.isDragging ? 9999 : 'auto',
                      }}
                    >
                      <div className="flex items-center gap-3 mr-2 p-3">
                        <span className="text-xl font-bold text-black">{index + 1}</span>
                        <span className="font-medium text-black">{layer.name}</span>
                      </div>
                      <div className="bg-[#2974FF] flex items-center justify-end p-4 rounded-r-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                        </svg>
                      </div>
                      
                    </li>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </div>
    </DragDropContext>
  );
};
