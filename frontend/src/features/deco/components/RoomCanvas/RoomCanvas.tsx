import roomImage from '@/assets/room.png';
import type { RefObject, TouchEvent as ReactTouchEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import PlacementGrid from './PlacementGrid';
import DragPreview from './DragPreview';
import type { TabId } from '@/features/game/shop/types/item';
import { useGrid } from '@/features/game/room/hooks/useGrid';
import type { SurfacePolygon, GridType } from '@/features/game/room/hooks/useGrid';
import { usePlacementController } from '@/features/deco/hooks/usePlacementController';
import { useDecoStore } from '@/features/deco/state/deco.store';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import type { Item } from '@/features/game/shop/types/item';
import { buildFootprint } from '@/features/deco/utils/grid';

const GRID_TYPES: readonly GridType[] = ['floor', 'leftWall', 'rightWall'];

const isGridType = (value: TabId | string | null | undefined): value is GridType =>
  GRID_TYPES.includes(value as GridType);

interface RoomCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  scale: number;
  position: { x: number; y: number };
  gridType: TabId | null;
  onGridTypeChange?: (gridType: TabId) => void;
  onAutoPlacementFail?: () => void;
}

/**
 * Renders the room background image and the grid overlay.
 * MVP: items and ghost are omitted for now.
 */
const RoomCanvas = ({
  containerRef,
  imageRef,
  scale,
  position,
  gridType,
  onGridTypeChange,
  onAutoPlacementFail,
}: RoomCanvasProps) => {
  const { surfacePolygon: _surfacePolygon, gridCells } = useGrid({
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
    for (const c of leftAll.gridCells) {
      map.set(c.id, c);
    }
    for (const c of rightAll.gridCells) {
      map.set(c.id, c);
    }
    for (const c of floorAll.gridCells) {
      map.set(c.id, c);
    }
    return map;
  }, [leftAll.gridCells, rightAll.gridCells, floorAll.gridCells]);

  const getFootprintCenter = useCallback(
    (cellId: string, xLength: number, yLength: number, footprintCellIds?: string[]) => {
      const ids =
        footprintCellIds && footprintCellIds.length > 0
          ? footprintCellIds
          : buildFootprint(cellId, xLength, yLength);
      const centers = ids
        .map((id) => allCellsMap.get(id)?.center)
        .filter((center): center is { x: number; y: number } => Boolean(center));
      if (centers.length === 0) {
        const anchor = allCellsMap.get(cellId)?.center;
        return anchor ? { x: anchor.x, y: anchor.y } : null;
      }
      return {
        x: centers.reduce((sum, current) => sum + current.x, 0) / centers.length,
        y: centers.reduce((sum, current) => sum + current.y, 0) / centers.length,
      };
    },
    [allCellsMap],
  );

  const { ghost, handlePointerMove, commitPlacement } = usePlacementController({
    gridCells,
    onAutoPlacementFail,
  });
  const dragSession = useDecoStore((s) => s.dragSession);
  const roomLayers = useDecoStore((s) => s.room.layers ?? []);
  const startDragFromPlaced = useDecoStore((s) => s.startDragFromPlaced);
  const placedItems = useDecoStore((s) => s.placedItems);
  const storeScale = useDecoStore((s) => s.scale);
  const cancelDrag = useDecoStore((s) => s.cancelDrag);
  const deleteDraggedItem = useDecoStore((s) => s.deleteDraggedItem);
  const isPointerActiveRef = useRef(false);

  useEffect(() => {
    if (!dragSession) {
      isPointerActiveRef.current = false;
    }
  }, [dragSession]);

  const ghostCells = ghost.footprintCellIds.length
    ? ghost.footprintCellIds
        .map((id) => gridCells.find((c) => c.id === id) ?? null)
        .filter((cell): cell is typeof gridCells[number] => Boolean(cell))
    : ghost.ghostCellId
      ? (() => {
          const single = gridCells.find((c) => c.id === ghost.ghostCellId);
          return single ? [single] : [];
        })()
      : [];
  const ghostHighlight = ghostCells.map((cell) => ({ polygon: cell.vertices }));

  const surfacesByType = useMemo(
    () => ({
      floor: floorAll.surfacePolygon,
      leftWall: leftAll.surfacePolygon,
      rightWall: rightAll.surfacePolygon,
    }),
    [floorAll.surfacePolygon, leftAll.surfacePolygon, rightAll.surfacePolygon],
  );

  const visibleSurfaceTypes = useMemo(() => {
    if (dragSession) {
      if (dragSession.allowedGridType && isGridType(dragSession.allowedGridType)) {
        return [dragSession.allowedGridType];
      }
      return roomLayers.filter(isGridType);
    }
    if (gridType && isGridType(gridType)) {
      return [gridType];
    }
    return [];
  }, [dragSession, roomLayers, gridType]);

  const surfacePolygons = useMemo(
    () =>
      visibleSurfaceTypes
        .map((type) => surfacesByType[type])
        .filter((polygon): polygon is SurfacePolygon => Boolean(polygon)),
    [visibleSurfaceTypes, surfacesByType],
  );

  const projectToOverlay = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cw = containerRef.current?.clientWidth ?? 0;
    const ch = containerRef.current?.clientHeight ?? 0;
    const overlayX = rect ? clientX - rect.left + cw : clientX;
    const overlayY = rect ? clientY - rect.top + ch : clientY;
    handlePointerMove(overlayX, overlayY);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (!dragSession) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-deco-control="true"]')) {
      return;
    }
    e.preventDefault();
    isPointerActiveRef.current = true;
    projectToOverlay(e.clientX, e.clientY);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragSession || !isPointerActiveRef.current) {
      return;
    }
    projectToOverlay(e.clientX, e.clientY);
  };

  const releasePointer = () => {
    isPointerActiveRef.current = false;
  };

  const onMouseUp = () => {
    if (!dragSession) {
      return;
    }
    releasePointer();
  };

  const onMouseLeave = () => {
    releasePointer();
  };

  const activeTouchIdRef = useRef<number | null>(null);

  const onTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (!dragSession) {
      return;
    }
    if (e.touches.length !== 1) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-deco-control="true"]')) {
      return;
    }
    const touch = e.touches[0];
    activeTouchIdRef.current = touch.identifier;
    isPointerActiveRef.current = true;
    projectToOverlay(touch.clientX, touch.clientY);
  };

  const onTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (!dragSession || activeTouchIdRef.current === null) {
      return;
    }
    const touch = Array.from(e.touches).find((t) => t.identifier === activeTouchIdRef.current);
    if (!touch) {
      return;
    }
    projectToOverlay(touch.clientX, touch.clientY);
  };

  const onTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (activeTouchIdRef.current === null) {
      return;
    }
    const stillActive = Array.from(e.touches).some((t) => t.identifier === activeTouchIdRef.current);
    if (!stillActive) {
      activeTouchIdRef.current = null;
      releasePointer();
    }
  };

  // Map itemId -> image for ghost and placed items (MVP: use mock data)
  const itemMetaById = useMemo(
    () => new Map<string, Item>(mockInventoryItems.map((it) => [String(it.id), it])),
    [],
  );
  const itemImageById = useMemo(
    () => new Map<string, string>(mockInventoryItems.map((it) => [String(it.id), it.image])),
    [],
  );

  const resolveOffsets = useCallback(
    (itemId: string, fallback?: { offsetX?: number; offsetY?: number }) => {
      const meta = itemMetaById.get(itemId);
      const offsetX = fallback?.offsetX ?? meta?.offsetX ?? 0;
      const offsetY = fallback?.offsetY ?? meta?.offsetY ?? 0;
      return { offsetX, offsetY };
    },
    [itemMetaById],
  );

  // no-op: previously used helper for cell-centered rendering (kept for reference)

  return (
    <div
      className="relative"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <PlacementGrid
        surfaces={surfacePolygons}
        highlight={ghostHighlight.length ? ghostHighlight : undefined}
        highlightState={ghost.isValid ? 'valid' : 'invalid'}
      />

      {/* Items overlay layer aligned with SVG coordinate space */}
      <div
        className="absolute z-20"
        style={{ width: '300%', height: '300%', left: '-100%', top: '-100%' }}
      >
        {/* Placeholder for item being moved */}
        {dragSession?.originalItem && (() => {
          const original = dragSession.originalItem;
          const src = itemImageById.get(original.itemId);
          const center = getFootprintCenter(
            original.cellId,
            original.xLength ?? 1,
            original.yLength ?? 1,
            original.footprintCellIds,
          );
          if (!center || !src) {
            return null;
          }
          const { offsetX, offsetY } = resolveOffsets(original.itemId, {
            offsetX: original.offsetX,
            offsetY: original.offsetY,
          });
          return (
            <img
              key={`placeholder-${original.id}`}
              src={src}
              alt={`${original.itemId}-placeholder`}
              className="absolute z-10 select-none pointer-events-none"
              style={{
                left: center.x + offsetX * storeScale,
                top: center.y + offsetY * storeScale,
                transform: `translate(-50%, -50%) scale(${storeScale})`,
                opacity: 0.25,
              }}
              draggable={false}
            />
          );
        })()}

        {/* Placed items */}
        {placedItems.map((pi) => {
          const src = itemImageById.get(pi.itemId);
          const center = getFootprintCenter(
            pi.cellId,
            pi.xLength ?? 1,
            pi.yLength ?? 1,
            pi.footprintCellIds,
          );
          if (!center || !src) {
            return null;
          }
          const { offsetX, offsetY } = resolveOffsets(pi.itemId, {
            offsetX: pi.offsetX,
            offsetY: pi.offsetY,
          });
          return (
            <img
              key={`placed-${pi.id}`}
              src={src}
              alt={pi.itemId}
              className="absolute z-20 select-none cursor-pointer"
              style={{
                left: center.x + offsetX * storeScale,
                top: center.y + offsetY * storeScale,
                transform: `translate(-50%, -50%) scale(${storeScale})`,
              }}
              draggable={false}
              data-deco-interactive="true"
              onMouseDown={(e) => {
                e.stopPropagation();
                if (dragSession) {
                  return;
                }
                const inferredGridType = pi.cellId.split('-')[0] as TabId;
                onGridTypeChange?.(inferredGridType);
                startDragFromPlaced(pi.id);
                isPointerActiveRef.current = true;
                projectToOverlay(e.clientX, e.clientY);
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
                if (dragSession) {
                  return;
                }
                if (e.touches.length !== 1) {
      return;
    }
                const inferredGridType = pi.cellId.split('-')[0] as TabId;
                onGridTypeChange?.(inferredGridType);
                startDragFromPlaced(pi.id);
                const touch = e.touches[0];
                activeTouchIdRef.current = touch.identifier;
                isPointerActiveRef.current = true;
                projectToOverlay(touch.clientX, touch.clientY);
              }}
            />
          );
        })}

        <DragPreview
          dragSession={dragSession}
          ghostCellId={ghost.ghostCellId}
          footprintCellIds={ghost.footprintCellIds}
          cellLookup={allCellsMap as Map<string, { center: { x: number; y: number } }>}
          itemImageById={itemImageById}
          scale={storeScale}
          resolveOffsets={resolveOffsets}
          onCommit={commitPlacement}
          onCancel={cancelDrag}
          onDelete={deleteDraggedItem}
          isValidPlacement={ghost.isValid}
        />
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
