import { useCallback, useEffect } from 'react';
import type { GridCell } from '@/features/game/room/hooks/useGrid';
import { findNearestCell } from '@/features/deco/utils/grid';
import { useDecoStore } from '@/features/deco/state/deco.store';
import type { PlacedItem } from '@/features/deco/types/deco.types';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import { TABS } from '@/features/game/shop/types/item';
import type { TabId } from '@/features/game/shop/types/item';

/**
 * usePlacementController 훅 옵션
 * @property gridCells - 화면 좌표계로 변환된 현재 격자 셀 목록
 */
interface UsePlacementControllerOptions {
  gridCells: GridCell[];
}

/** 고스트 상태 타입 */
type GhostState = { ghostCellId: string | null };

/**
 * 배치 컨트롤러 훅 (MVP)
 * - 고스트 셀 스냅(가까운 셀), 클릭 시 커밋
 * - 기존 배치 아이템을 집을 때는 store에 저장된 셀에서 즉시 고스트 시작
 */
export function usePlacementController({
  gridCells,
}: UsePlacementControllerOptions): {
  ghost: GhostState;
  handlePointerMove: (px: number, py: number) => void;
  commitPlacement: () => boolean;
} {
  const mode = useDecoStore(s => s.mode);
  const selectedItemId = useDecoStore(s => s.selectedItemId);
  const placedItems = useDecoStore(s => s.placedItems);
  const commitMove = useDecoStore(s => s.commitMove);
  const storeGhostCellId = useDecoStore(s => s.ghostCellId);
  const movingPlacedId = useDecoStore(s => s.movingPlacedId);
  const setGhostCell = useDecoStore(s => s.setGhostCell);

  // 배치 가능 영역 계산(아이템 카테고리 → TabId)
  const tabIdByName = new Map<string, TabId>(TABS.map(t => [t.name, t.id]));
  const itemAreaById = new Map<string, TabId | undefined>(
    mockInventoryItems.map(it => [String(it.id), tabIdByName.get(it.category as string)])
  );
  const allowedArea: TabId | undefined = selectedItemId ? itemAreaById.get(selectedItemId) : undefined;

  /**
   * 포인터 이동 시 가장 가까운 셀로 고스트 스냅
   */
  const handlePointerMove = useCallback(
    (px: number, py: number): void => {
      // Move 모드가 아니면 고스트 비활성
      if (mode !== 'move') {
        setGhostCell(null);
        return;
      }
      const candidates = allowedArea ? gridCells.filter(c => c.gridType === allowedArea) : gridCells;
      const nearest = findNearestCell(candidates, px, py);
      setGhostCell(nearest?.id ?? null);
    },
    [gridCells, mode, setGhostCell, allowedArea],
  );

  /**
   * 현재 고스트 위치로 배치 커밋
   */
  const commitPlacement = useCallback((): boolean => {
    // Move 모드, 선택된 아이템, 고스트가 있어야 커밋 가능
    if (mode !== 'move' || !selectedItemId || !storeGhostCellId) {
      return false;
    }
    // 동일 셀 중복 배치 방지(간단 체크)
    if (placedItems.some((p: PlacedItem) => p.cellId === storeGhostCellId)) {
      return false;
    }
    commitMove(storeGhostCellId);
    return true;
  }, [storeGhostCellId, mode, commitMove, placedItems, selectedItemId]);

  /**
   * Move 모드 진입 시 고스트 초기 위치 설정(모바일: 호버 없음)
   * - 1순위: store에 이미 지정된 고스트 셀 사용
   * - 2순위: 기존 배치 아이템을 집은 경우 폴백 금지(스토어 세팅 대기)
   * - 3순위: 인벤토리 시작이고 기억 위치가 없으면 (0,0) 근접 셀 1회 세팅
   */
  useEffect(() => {
    if (mode !== 'move' || !selectedItemId) return;
    if (storeGhostCellId) return;
    if (movingPlacedId) return;
    const candidates = allowedArea ? gridCells.filter(c => c.gridType === allowedArea) : gridCells;
    const nearest = findNearestCell(candidates, 0, 0);
    setGhostCell(nearest?.id ?? null);
  }, [
    mode,
    selectedItemId,
    gridCells,
    storeGhostCellId,
    movingPlacedId,
    setGhostCell,
    allowedArea,
  ]);

  return {
    ghost: { ghostCellId: storeGhostCellId },
    handlePointerMove,
    commitPlacement,
  };
}
