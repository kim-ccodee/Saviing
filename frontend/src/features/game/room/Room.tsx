import roomImage from '@/assets/room.png';
import type { RefObject } from 'react';
import type { TabId } from '@/features/game/shop/types/item';
import { useGrid } from './hooks/useGrid';

interface RoomProps {
  containerRef: RefObject<HTMLDivElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  scale: number;
  position: { x: number; y: number };
  gridType: TabId | null;
}

const Room = ({
  containerRef,
  imageRef,
  scale,
  position,
  gridType,
}: RoomProps) => {
  const { surfacePolygon } = useGrid({
    scale,
    position,
    roomImageRef: imageRef,
    containerRef,
    gridType,
  });

  return (
    <div className="relative">
      {/* Surface plane overlay */}
      <svg
        className="pointer-events-none absolute z-10"
        style={{ width: '300%', height: '300%', left: '-100%', top: '-100%' }}
      >
        {surfacePolygon ? (
          <polygon
            points={surfacePolygon.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="var(--secondary)"
            fillOpacity={0.5}
          />
        ) : null}
      </svg>

      {/* Room Image */}
      <img
        ref={imageRef}
        src={roomImage}
        alt="room"
        className="block h-auto w-full origin-center px-4"
        style={{
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          willChange: 'transform',
        }}
        draggable={false}
      />
    </div>
  );
};

export default Room;
