import React from 'react';
import { useRoomStore, type PlacedItem } from '@/features/game/room/store/useRoomStore';

interface DraggableItemProps {
  item: PlacedItem;
  setDragStart: (pos: { x: number; y: number }) => void;
}

const DraggableItem: React.FC<DraggableItemProps> = ({ item, setDragStart }) => {
  const { setDraggedItem, draggedItemInstanceId, removeItem } = useRoomStore();
  const isDragging = draggedItemInstanceId === item.instanceId;

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation(); // 방 전체가 드래그되는 것을 방지
    setDraggedItem(item.instanceId);
    setDragStart({
      x: e.clientX - item.x,
      y: e.clientY - item.y,
    });
  };

  const handleClick = (e: React.MouseEvent) => {
    // 드래그 중이 아닐 때만 클릭으로 간주하여 제거
    if (draggedItemInstanceId === null) {
      e.stopPropagation();
      removeItem(item.instanceId);
    }
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      style={{
        position: 'absolute',
        left: item.x,
        top: item.y,
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isDragging ? 1000 : 100,
        userSelect: 'none',
      }}
    >
      <img src={item.image} alt={item.name} style={{ pointerEvents: 'none' }} />
    </div>
  );
};

export default DraggableItem;
