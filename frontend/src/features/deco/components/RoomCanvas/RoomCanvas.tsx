import roomImage from '@/assets/room.png';
import type { RefObject } from 'react';
import { useMemo } from 'react';
import PlacementGrid from './PlacementGrid';
import type { TabId } from '@/features/game/shop/types/item';
import { useGrid } from '@/features/game/room/hooks/useGrid';
import { usePlacementController } from '@/features/deco/hooks/usePlacementController';
import { useDecoStore } from '@/features/deco/state/deco.store';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';

interface RoomCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  scale: number;
  position: { x: number; y: number };
  gridType: TabId | null;
}

/**
 * Renders the room background image and the grid overlay.
 * MVP: items and ghost are omitted for now.
 */
const RoomCanvas = ({ containerRef, imageRef, scale, position, gridType }: RoomCanvasProps) => {
  const { gridLines, gridCells } = useGrid({
    scale,
    position,
    roomImageRef: imageRef,
    containerRef,
    gridType,
  });

  // Build a map of all cells across all areas so placed items are always visible
  const leftAll = useGrid({ scale, position, roomImageRef: imageRef, containerRef, gridType: 'leftWall' });
  const rightAll = useGrid({ scale, position, roomImageRef: imageRef, containerRef, gridType: 'rightWall' });
  const floorAll = useGrid({ scale, position, roomImageRef: imageRef, containerRef, gridType: 'floor' });

  const allCellsMap = useMemo(() => {
    const map = new Map<string, typeof leftAll.gridCells[number]>();
    for (const c of leftAll.gridCells) map.set(c.id, c);
    for (const c of rightAll.gridCells) map.set(c.id, c);
    for (const c of floorAll.gridCells) map.set(c.id, c);
    return map;
  }, [leftAll.gridCells, rightAll.gridCells, floorAll.gridCells]);

  const { ghost, handlePointerMove, commitPlacement } = usePlacementController({ gridCells });
  const setMode = useDecoStore((s) => s.setMode);
  const setSelectedItemId = useDecoStore((s) => s.setSelectedItemId);
  const beginMovePlaced = useDecoStore((s) => s.beginMovePlaced);
  const removeItem = useDecoStore((s) => s.removeItem);
  const mode = useDecoStore((s) => s.mode);
  const placedItems = useDecoStore((s) => s.placedItems);
  const selectedItemId = useDecoStore((s) => s.selectedItemId);
  const storeScale = useDecoStore((s) => s.scale);

  const ghostVertices = ghost.ghostCellId
    ? gridCells.find((c) => c.id === ghost.ghostCellId)?.vertices ?? null
    : null;

  const onMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cw = containerRef.current?.clientWidth ?? 0;
    const ch = containerRef.current?.clientHeight ?? 0;
    const overlayX = rect ? e.clientX - rect.left + cw : e.clientX;
    const overlayY = rect ? e.clientY - rect.top + ch : e.clientY;
    handlePointerMove(overlayX, overlayY);
  };
  const onClick = () => {
    const ok = commitPlacement();
    if (ok) {
      setMode('idle');
      setSelectedItemId(null);
    }
  };

  // Map itemId -> image for ghost and placed items (MVP: use mock data)
  const itemImageById = new Map<string, string>(
    mockInventoryItems.map((it) => [String(it.id), it.image])
  );

  // no-op: previously used helper for cell-centered rendering (kept for reference)

  return (
    <div className="relative" onMouseMove={onMove} onClick={onClick}>
      <PlacementGrid gridLines={gridLines} highlight={ghostVertices ?? undefined} />

      {/* Items overlay layer aligned with SVG coordinate space */}
      <div
        className="absolute z-20"
        style={{ width: '300%', height: '300%', left: '-100%', top: '-100%' }}
      >
        {/* Placed items */}
        {placedItems.map((pi) => {
          const cell = allCellsMap.get(pi.cellId);
          if (!cell) return null;
          const src = itemImageById.get(pi.itemId);
          if (!src) return null;
          const left = cell.center.x;
          const top = cell.center.y;
          return (
            <img
              key={`placed-${pi.id}`}
              src={src}
              alt={pi.itemId}
              className="absolute z-20 select-none cursor-pointer"
              style={{ left, top, transform: `translate(-50%, -50%) scale(${storeScale})` }}
              draggable={false}
              data-deco-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                if (mode === 'move') {
                  beginMovePlaced(pi.id);
                } else if (mode === 'delete') {
                  removeItem(pi.id);
                }
              }}
            />
          );
        })}

        {/* Ghost item (semi-transparent), snapped to highlighted cell center */}
        {selectedItemId && ghost.ghostCellId && (() => {
          const src = itemImageById.get(selectedItemId);
          const cell = allCellsMap.get(ghost.ghostCellId);
          if (!src || !cell) return null;
          const left = cell.center.x;
          const top = cell.center.y;
          return (
            <img
              src={src}
              alt={selectedItemId}
              className="absolute z-10 select-none pointer-events-none"
              style={{ left, top, transform: `translate(-50%, -50%) scale(${storeScale})`, opacity: 0.6 }}
              draggable={false}
            />
          );
        })()}
      </div>

      <img
        ref={imageRef}
        src={roomImage}
        alt="room"
        className="block h-auto w-full origin-center px-4"
        style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`, willChange: 'transform' }}
        draggable={false}
      />
    </div>
  );
};

export default RoomCanvas;
