import { useCallback, useState } from 'react';
import type { GridCell } from '@/features/game/room/hooks/useGrid';
import { findNearestCell } from '@/features/deco/utils/grid';
import { useDecoStore } from '@/features/deco/state/deco.store';
import type { PlacedItem } from '@/features/deco/types/deco.types';

interface UsePlacementControllerOptions {
  gridCells: GridCell[];
}

interface PlacementState {
  ghostCellId: string | null;
}

/**
 * Minimal placement controller: tracks ghost cell under cursor and can commit placement.
 * MVP: only supports snapping to nearest cell center and simple occupancy check.
 */
export function usePlacementController({ gridCells }: UsePlacementControllerOptions) {
  const mode = useDecoStore((s) => s.mode);
  const selectedItemId = useDecoStore((s) => s.selectedItemId);
  const placedItems = useDecoStore((s) => s.placedItems);
  const commitMove = useDecoStore((s) => s.commitMove);
  const [ghost, setGhost] = useState<PlacementState>({ ghostCellId: null });

  const handlePointerMove = useCallback(
    (px: number, py: number) => {
      if (mode !== 'move') {
        setGhost({ ghostCellId: null });
        return;
      }
      const nearest = findNearestCell(gridCells, px, py);
      setGhost({ ghostCellId: nearest?.id ?? null });
    },
    [gridCells, mode],
  );

  const commitPlacement = useCallback(() => {
    if (mode !== 'move' || !selectedItemId || !ghost.ghostCellId) return false;
    // preventing duplicate placement on same cell (very naive)
    if (placedItems.some((p: PlacedItem) => p.cellId === ghost.ghostCellId)) return false;
    commitMove(ghost.ghostCellId);
    return true;
  }, [ghost.ghostCellId, mode, commitMove, placedItems, selectedItemId]);

  return { ghost, handlePointerMove, commitPlacement };
}
