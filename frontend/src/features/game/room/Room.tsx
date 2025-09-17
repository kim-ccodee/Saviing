import roomImage from '@/assets/room.png';
import { useEffect, useRef, useState } from 'react';
import { useGestures } from './hooks/useGestures';
import { useGrid } from './hooks/useGrid';
import type { TabId } from '@/features/game/shop/types/item';
import { useRoomStore } from './store/useRoomStore';
import DraggableItem from './components/DraggableItem';

// 외부로부터 전달받는 gridType
interface RoomProps {
  gridType: TabId | null;
}

const Room = ({ gridType }: RoomProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const { scale, position } = useGestures({
    containerRef,
    targetRef: imageRef,
  });

  const { gridLines, gridCells } = useGrid({
    scale,
    position,
    roomImageRef: imageRef,
    containerRef,
    gridType,
  });

  const {
    placedItems,
    draggedItemInstanceId,
    updateItemPosition,
    setDraggedItem,
    highlightedCellIds,
    setHighlightedCells,
    setGridCells,
  } = useRoomStore();
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // useGrid's gridCells이 변경될 때마다 방 store의 gridCells 업데이트
  useEffect(() => {
    setGridCells(gridCells);
  }, [gridCells, setGridCells]);

  const findClosestCell = (x: number, y: number) => {
    if (gridCells.length === 0) {return null;}

    let closestCell = null;
    let minDistance = Infinity;

    for (const cell of gridCells) {
      const distance = Math.sqrt(
        Math.pow(cell.center.x - x, 2) + Math.pow(cell.center.y - y, 2),
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestCell = cell;
      }
    }
    return closestCell;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggedItemInstanceId !== null) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      updateItemPosition(draggedItemInstanceId, newX, newY);

      const closestCell = findClosestCell(newX, newY);
      if (closestCell) {
        setHighlightedCells([closestCell.id]);
      } else {
        setHighlightedCells([]);
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (draggedItemInstanceId !== null) {
      const finalX = e.clientX - dragStart.x;
      const finalY = e.clientY - dragStart.y;
      const closestCell = findClosestCell(finalX, finalY);

      if (closestCell) {
        // Snap to the center of the closest cell
        updateItemPosition(draggedItemInstanceId, closestCell.center.x, closestCell.center.y);
      } else {
        // No cell found, just update to the final position
        updateItemPosition(draggedItemInstanceId, finalX, finalY);
      }

      setDraggedItem(null);
      setHighlightedCells([]);
    }
  };

  return (
    <div 
      className="relative" 
      onMouseMove={handleMouseMove} 
      onMouseUp={handleMouseUp} 
      onMouseLeave={handleMouseUp}
    >
      {/* SVG 그리드 오버레이 */}
      <svg
        className="pointer-events-none absolute z-1"
        style={{
          width: '300%',
          height: '300%',
          left: '-100%',
          top: '-100%',
        }}
      >
        {/* 그리드 선 */}
        {gridLines.map((line, index) => (
          <line key={`line-${index}`} {...line} stroke="rgba(255, 38, 38, 0.7)" strokeWidth={1} />
        ))}
        {/* 그리드 셀 하이라이트 */}
        {gridCells
          .filter(cell => highlightedCellIds.includes(cell.id))
          .map(cell => (
            <polygon
              key={`poly-${cell.id}`}
              points={cell.vertices.map(p => `${p.x},${p.y}`).join(' ')}
              fill="rgba(255, 255, 0, 0.5)" /* 노란색 하이라이트 */
            />
          ))}
      </svg>

      {/* 방 이미지와 제스처를 위한 컨테이너 */}
      <div
        ref={containerRef}
        className="touch-none"
        style={{ cursor: scale > 1 ? 'grab' : 'default' }}
      >
        <img
          ref={imageRef}
          src={roomImage}
          alt="room"
          className="block h-auto w-full origin-center px-4"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            willChange: 'transform',
          }}
          draggable="false"
        />
      </div>

      {/* 드래그 가능한 아이템들 */}
      {placedItems.map(item => (
        <DraggableItem key={item.instanceId} item={item} setDragStart={setDragStart} />
      ))}
    </div>
  );
};

export default Room;
