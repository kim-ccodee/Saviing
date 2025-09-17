import { useCallback, useState } from 'react';
import type { GridCell } from '@/features/game/room/hooks/useGrid';
import { findNearestCell } from '@/features/deco/utils/grid';
import { useDecoStore } from '@/features/deco/state/deco.store';
import type { PlacedItem } from '@/features/deco/types/deco.types';

interface UsePlacementControllerOptions {
  gridCells: GridCell[]; // 화면에 표시된 그리드 셀들의 배열
}

interface PlacementState {
  ghostCellId: string | null; // 현재 포인터(드래그 대상)가 가장 가까이 있는 셀의 id를 저장
}

/**
 * Minimal placement controller: 커서 아래의 유령 셀(임시 표시)를 추적 + 실제 배치 수행
 * MVP: 가까운 셀의 중심에만 위치가 맞춰지고, 셀 점유 여부를 하이라이트로 표시
 */
export function usePlacementController({ gridCells }: UsePlacementControllerOptions) {
  const mode = useDecoStore((s) => s.mode);
  const selectedItemId = useDecoStore((s) => s.selectedItemId); // 현재 사용자 선택한 아이템
  const placedItems = useDecoStore((s) => s.placedItems); // 현재 방에 배치된 아이템 목록 (중복 셀 검사용)
  const commitMove = useDecoStore((s) => s.commitMove); // 선택된 아이템을 특정 셀로 옮기는 함수
  const [ghost, setGhost] = useState<PlacementState>({ ghostCellId: null });

  // 1. 포인터 이동 로직: 드래그 중에 포인터 위치에 따라 "아이템을 놓으면 여기에 놓일 것"이라는 '미리보기(고스트)'를 표시하기 위함.
  const handlePointerMove = useCallback(
    (px: number, py: number) => {
      if (mode !== 'move') {
        setGhost({ ghostCellId: null });
        return;
      }
      const nearest = findNearestCell(gridCells, px, py); // 가장 가까운 셀 찾기
      setGhost({ ghostCellId: nearest?.id ?? null });
    },
    [gridCells, mode],
  );

  // 2. 배치 확정 로직: 사용자가 놓기 액선을 실행했을 때, 실제로 저장소에 변경 요청
  const commitPlacement = useCallback(() => {
    if (mode !== 'move' || !selectedItemId || !ghost.ghostCellId) return false;
    // 같은 셀 중복 배치 방지
    if (placedItems.some((p: PlacedItem) => p.cellId === ghost.ghostCellId)) return false;
    commitMove(ghost.ghostCellId);
    return true;
  }, [ghost.ghostCellId, mode, commitMove, placedItems, selectedItemId]);

  return { ghost, handlePointerMove, commitPlacement };
}
