import roomImage from '@/assets/room.png';
import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo } from 'react';
import PlacementGrid from './PlacementGrid';
import type { TabId } from '@/features/game/shop/types/item';
import { TABS } from '@/features/game/shop/types/item';
import { useGrid } from '@/features/game/room/hooks/useGrid';
import { usePlacementController } from '@/features/deco/hooks/usePlacementController';
import { useDecoStore } from '@/features/deco/state/deco.store';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import { findNearestCell } from '@/features/deco/utils/grid';

/**
 * RoomCanvas props
 * @property containerRef - 외부 제스처/오버레이 좌표계 기준이 되는 컨테이너 ref
 * @property imageRef - 룸 배경 이미지 ref (useGrid 계산 기준)
 * @property scale - 현재 룸 스케일 (이미지 transform에 사용)
 * @property position - 현재 룸 translate 위치 (이미지 transform에 사용)
 * @property gridType - 현재 표시 중인 그리드 타입(좌/우 벽, 바닥)
 */
interface RoomCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  scale: number;
  position: { x: number; y: number };
  gridType: TabId | null;
}

/**
 * RoomCanvas
 * - 룸 배경 + 격자 오버레이 + 배치된 아이템 + 고스트 아이템 렌더링
 * - 아이템은 항상 표시(활성 그리드와 무관)하며, 클릭으로 move/delete 동작
 */
const RoomCanvas = ({ containerRef, imageRef, scale, position, gridType }: RoomCanvasProps) => {
  const { gridLines } = useGrid({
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

  // 모든 영역의 셀을 합쳐 컨트롤러/이동에 사용 (인벤토리에서 바로 고스트 시작 가능)
  const allCellsCombined = useMemo(
    () => [...leftAll.gridCells, ...rightAll.gridCells, ...floorAll.gridCells],
    [leftAll.gridCells, rightAll.gridCells, floorAll.gridCells],
  );

  const { ghost } = usePlacementController({ gridCells: allCellsCombined });
  const setMode = useDecoStore((s) => s.setMode);
  const setSelectedItemId = useDecoStore((s) => s.setSelectedItemId);
  const beginMovePlaced = useDecoStore((s) => s.beginMovePlaced);
  const removeItem = useDecoStore((s) => s.removeItem);
  const mode = useDecoStore((s) => s.mode);
  const placedItems = useDecoStore((s) => s.placedItems);
  const selectedItemId = useDecoStore((s) => s.selectedItemId);
  const storeScale = useDecoStore((s) => s.scale);
  const commitMove = useDecoStore((s) => s.commitMove);
  const setGhostCell = useDecoStore((s) => s.setGhostCell);
  const movingPlacedId = useDecoStore((s) => s.movingPlacedId);
  const showDialog = useDecoStore((s) => s.showDialog);


  /**
   * 클라이언트 좌표를 오버레이 좌표계로 변환
   */
  const toOverlayPoint = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cw = containerRef.current?.clientWidth ?? 0;
    const ch = containerRef.current?.clientHeight ?? 0;
    return {
      x: rect ? clientX - rect.left + cw : clientX,
      y: rect ? clientY - rect.top + ch : clientY,
    };
  }, [containerRef]);

  // 캔버스 클릭 시: 고스트를 클릭 위치의 근접 셀로 이동(커밋하지 않음)
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'move' || !selectedItemId) return;
    const { x, y } = toOverlayPoint(e.clientX, e.clientY);
    // 선택 아이템의 허용 영역을 즉시 계산하여 TDZ/참조 순서 문제를 피함
    const tabMap = new Map<string, TabId>(TABS.map(t => [t.name, t.id]));
    const areaMap = new Map<string, TabId | undefined>(
      mockInventoryItems.map(it => [String(it.id), tabMap.get(it.category as string)])
    );
    const area = areaMap.get(selectedItemId);
    const candidates = area ? allCellsCombined.filter(c => c.gridType === area) : allCellsCombined;
    const nearest = findNearestCell(candidates, x, y);
    if (!nearest) return;
    setGhostCell(nearest.id);
  }, [allCellsCombined, mode, selectedItemId, setGhostCell, toOverlayPoint]);

  // 인벤토리에서 처음 고스트 진입 시(ghostCellId가 아직 없음) 화면 중앙 근처 허용 영역 셀로 초기 스냅
  // overlay 좌표계 특성상 중심점은 (containerWidth * 1.5, containerHeight * 1.5)
  // 허용 영역이 있으면 해당 영역 셀만 대상으로 최근접 셀을 선택
  // 이 로직은 usePlacementController의 (0,0) 폴백보다 화면 중앙이 더 직관적으로 보이도록 보완합니다.
  const initCenterSnap = useCallback(() => {
    if (mode !== 'move' || !selectedItemId || ghost.ghostCellId) return;
    const cw = containerRef.current?.clientWidth ?? 0;
    const ch = containerRef.current?.clientHeight ?? 0;
    const centerX = cw + cw / 2;
    const centerY = ch + ch / 2;
    const tabMap = new Map<string, TabId>(TABS.map(t => [t.name, t.id]));
    const areaMap = new Map<string, TabId | undefined>(
      mockInventoryItems.map(it => [String(it.id), tabMap.get(it.category as string)])
    );
    const area = areaMap.get(selectedItemId);
    const candidates = area ? allCellsCombined.filter(c => c.gridType === area) : allCellsCombined;
    const nearest = findNearestCell(candidates, centerX, centerY);
    if (nearest) setGhostCell(nearest.id);
  }, [allCellsCombined, containerRef, ghost.ghostCellId, mode, selectedItemId, setGhostCell]);

  // 중앙 스냅 초기화 트리거 (렌더 중 setState 방지: useEffect 사용)
  useEffect(() => {
    initCenterSnap();
  }, [initCenterSnap, allCellsCombined.length]);

  // Map itemId -> image for ghost and placed items (MVP: use mock data)
  const itemImageById = useMemo(
    () => new Map<string, string>(mockInventoryItems.map(it => [String(it.id), it.image])),
    [],
  );

  // 아이템 배치 가능 영역 매핑: itemId -> TabId(leftWall/rightWall/floor)
  const tabIdByName = useMemo(() => new Map<string, TabId>(TABS.map(t => [t.name, t.id])), []);
  const itemAreaById = useMemo(
    () => new Map<string, TabId | undefined>(
      mockInventoryItems.map(it => [String(it.id), tabIdByName.get(it.category as string)])
    ),
    [tabIdByName],
  );
  // 이전 시도에서 남은 선언이므로 제거 (allowedArea는 핸들러 내부에서 즉시 계산)
  // const allowedArea: TabId | undefined = selectedItemId ? itemAreaById.get(selectedItemId) : undefined;
  // TS noUnusedLocals 방지: 현재 블록은 사용하지 않으므로 무해 참조로 표시
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  void tabIdByName;
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  void itemAreaById;

  // no-op: previously used helper for cell-centered rendering (kept for reference)

  return (
    <div className="relative" onClick={handleCanvasClick}>
      <PlacementGrid gridLines={gridLines} />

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
                // 배치된 아이템 클릭 시: 해당 아이템을 집어 고스트 모드 진입
                if (mode && mode === 'move' && movingPlacedId && movingPlacedId !== pi.id) {
                  showDialog('다른 아이템을 이동 중입니다. 배치를 완료하세요.');
                  return;
                }
                beginMovePlaced(pi.id);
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

        {/* 고스트 위치에 배치/삭제 버튼(툴팁 대용) */}
        {selectedItemId && ghost.ghostCellId && (() => {
          const cell = allCellsMap.get(ghost.ghostCellId);
          if (!cell) return null;
          const left = cell.center.x;
          const top = cell.center.y - 40; // 이미지 위쪽 약간 떨어진 위치
          return (
            <div
              className="absolute z-30 flex gap-2"
              style={{ left, top, transform: 'translate(-50%, -50%)' }}
            >
              <button
                type="button"
                className="rounded bg-primary px-3 py-1 text-sm font-semibold text-white shadow"
                onClick={(e) => {
                  e.stopPropagation();
                  // 점유 여부 체크
                  if (placedItems.some(p => p.cellId === ghost.ghostCellId)) {
                    showDialog('이미 다른 물건이 배치되어 있습니다.');
                    return;
                  }
                  commitMove(ghost.ghostCellId!);
                  setMode('idle');
                  setSelectedItemId(null);
                  setGhostCell(null);
                }}
              >
                배치
              </button>
              <button
                type="button"
                className="rounded bg-red-600 px-3 py-1 text-sm font-semibold text-white shadow"
                onClick={(e) => {
                  e.stopPropagation();
                  // 이동 중인 기존 아이템 삭제(인벤토리에서 시작한 경우는 단순 취소)
                  if (movingPlacedId) {
                    // 이미 beginMovePlaced에서 placedItems에서 제거됨 → 그대로 종료
                    setMode('idle');
                    setSelectedItemId(null);
                    setGhostCell(null);
                  } else {
                    // 인벤토리 시작 고스트는 취소만 수행
                    setMode('idle');
                    setSelectedItemId(null);
                    setGhostCell(null);
                  }
                }}
              >
                삭제
              </button>
            </div>
          );
        })()}

        {/* 배치된 아이템 각각의 삭제 버튼 (idle 상태에서만 활성) */}
        {mode !== 'move' && placedItems.map((pi) => {
          const cell = allCellsMap.get(pi.cellId);
          if (!cell) return null;
          const left = cell.center.x + 24;
          const top = cell.center.y - 24;
          return (
            <button
              key={`del-${pi.id}`}
              type="button"
              className="absolute z-30 rounded-full bg-red-600 px-2 py-1 text-xs font-semibold text-white shadow"
              style={{ left, top, transform: 'translate(-50%, -50%)' }}
              onClick={(e) => {
                e.stopPropagation();
                removeItem(pi.id);
              }}
            >
              삭제
            </button>
          );
        })}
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
