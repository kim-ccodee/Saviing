import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GridCell } from '@/features/game/room/hooks/useGrid';
import { buildFootprint, findNearestCell } from '@/features/deco/utils/grid';
import { useDecoStore } from '@/features/deco/state/deco.store';

interface UsePlacementControllerOptions {
  gridCells: GridCell[]; // 화면에 표시된 그리드 셀들의 배열
  onAutoPlacementFail?: () => void;
}

interface PlacementState {
  ghostCellId: string | null; // 현재 포인터(드래그 대상)가 가장 가까이 있는 셀의 id를 저장
  footprintCellIds: string[];
  isValid: boolean;
}

/**
 * Minimal placement controller: 커서 아래의 유령 셀(임시 표시)를 추적 + 실제 배치 수행
 * MVP: 가까운 셀의 중심에만 위치가 맞춰지고, 셀 점유 여부를 하이라이트로 표시
 */
export const usePlacementController = ({
  gridCells,
  onAutoPlacementFail,
}: UsePlacementControllerOptions) => {
  const dragSession = useDecoStore((s) => s.dragSession);
  const placedItems = useDecoStore((s) => s.placedItems); // 현재 방에 배치된 아이템 목록 (중복 셀 검사용)
  const commitPlacementToStore = useDecoStore((s) => s.commitPlacement);
  const updateHoverCell = useDecoStore((s) => s.updateHoverCell);
  const [ghost, setGhost] = useState<PlacementState>({
    ghostCellId: null,
    footprintCellIds: [],
    isValid: false,
  });
  const autoPlacementNotifiedRef = useRef(false);

  useEffect(() => {
    if (!dragSession) {
      setGhost({ ghostCellId: null, footprintCellIds: [], isValid: false });
    }
  }, [dragSession]);

  useEffect(() => {
    autoPlacementNotifiedRef.current = false;
  }, [dragSession?.itemId, dragSession?.originPlacedId]);

  const gridCellIdSet = useMemo(() => new Set(gridCells.map((cell) => cell.id)), [gridCells]);

  const occupiedCellIds = useMemo(() => {
    const occupied = new Set<string>();
    placedItems.forEach((placed) => {
      const footprint =
        placed.footprintCellIds && placed.footprintCellIds.length > 0
          ? placed.footprintCellIds
          : buildFootprint(placed.cellId, placed.xLength ?? 1, placed.yLength ?? 1);
      footprint.forEach((id) => occupied.add(id));
    });
    return occupied;
  }, [placedItems]);

  useEffect(() => {
    if (!dragSession) {
      return;
    }
    if (dragSession.originPlacedId) {
      return;
    }
    if (dragSession.hoverCellId) {
      return;
    }

    const xLength = dragSession.xLength ?? 1;
    const yLength = dragSession.yLength ?? 1;

    const candidate = gridCells.find((cell) => {
      if (dragSession.allowedGridType && cell.gridType !== dragSession.allowedGridType) {
        return false;
      }
      const footprint = buildFootprint(cell.id, xLength, yLength);
      const footprintWithinGrid =
        footprint.length === xLength * yLength && footprint.every((id) => gridCellIdSet.has(id));
      if (!footprintWithinGrid) {
        return false;
      }
      const cellsAreFree = footprint.every((id) => !occupiedCellIds.has(id));
      return cellsAreFree;
    });

    if (!candidate) {
      setGhost({ ghostCellId: null, footprintCellIds: [], isValid: false });
      updateHoverCell(null);
      if (!autoPlacementNotifiedRef.current) {
        onAutoPlacementFail?.();
        autoPlacementNotifiedRef.current = true;
      }
      return;
    }

    const nextFootprint = buildFootprint(candidate.id, xLength, yLength);
    setGhost({ ghostCellId: candidate.id, footprintCellIds: nextFootprint, isValid: true });
    updateHoverCell(candidate.id);
    autoPlacementNotifiedRef.current = false;
  }, [
    dragSession,
    gridCells,
    gridCellIdSet,
    occupiedCellIds,
    updateHoverCell,
    onAutoPlacementFail,
  ]);

  // 1. 포인터 이동 로직: 드래그 중에 포인터 위치에 따라 "아이템을 놓으면 여기에 놓일 것"이라는 '미리보기(고스트)'를 표시하기 위함.
  const handlePointerMove = useCallback(
    (px: number, py: number) => {
      if (!dragSession) {
        setGhost({ ghostCellId: null, footprintCellIds: [], isValid: false });
        return;
      }
      const nearest = findNearestCell(gridCells, px, py); // 가장 가까운 셀 찾기
      const nextGhostId = nearest?.id ?? null;
      if (!nextGhostId || !nearest) {
        setGhost({ ghostCellId: null, footprintCellIds: [], isValid: false });
        updateHoverCell(null);
        return;
      }

      const xLength = dragSession.xLength ?? 1;
      const yLength = dragSession.yLength ?? 1;
      const candidateFootprint = buildFootprint(nextGhostId, xLength, yLength);
      const footprintWithinGrid =
        candidateFootprint.length === xLength * yLength &&
        candidateFootprint.every((id) => gridCellIdSet.has(id));
      const matchesGridRule =
        !dragSession.allowedGridType || dragSession.allowedGridType === nearest.gridType;
      const cellsAreFree = candidateFootprint.every((id) => !occupiedCellIds.has(id));
      const isValidPlacement = Boolean(footprintWithinGrid && matchesGridRule && cellsAreFree);

      setGhost({
        ghostCellId: nextGhostId,
        footprintCellIds: candidateFootprint,
        isValid: isValidPlacement,
      });
      updateHoverCell(nextGhostId);
    },
    [
      gridCells,
      dragSession,
      updateHoverCell,
      gridCellIdSet,
      occupiedCellIds,
    ],
  );

  // 2. 배치 확정 로직: 사용자가 놓기 액션을 실행했을 때, 실제로 저장소에 변경 요청
  const commitPlacement = useCallback(() => {
    if (!dragSession || !ghost.ghostCellId) {
      return false;
    }

    const targetCell = gridCells.find((c) => c.id === ghost.ghostCellId);
    if (!targetCell) {
      return false;
    }
    if (dragSession.allowedGridType && dragSession.allowedGridType !== targetCell.gridType) {
      return false;
    }

    if (!ghost.isValid) {
      return false;
    }

    commitPlacementToStore(ghost.ghostCellId, ghost.footprintCellIds);
    setGhost({ ghostCellId: null, footprintCellIds: [], isValid: false });
    return true;
  }, [dragSession, ghost, commitPlacementToStore, gridCells]);

  return { ghost, handlePointerMove, commitPlacement };
};
