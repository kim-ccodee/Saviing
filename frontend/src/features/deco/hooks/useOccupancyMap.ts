import { useMemo } from 'react';
import type { PlacedItem } from '@/features/deco/types/deco.types';
import { buildFootprint } from '@/features/deco/utils/grid';

/**
 * Build a Set of occupied cell ids from placed items.
 */
export function useOccupancyMap(items: PlacedItem[]) {
  return useMemo(() => {
    const occupied = new Set<string>();
    items.forEach((item) => {
      const cells =
        item.footprintCellIds && item.footprintCellIds.length > 0
          ? item.footprintCellIds
          : buildFootprint(item.cellId, item.xLength ?? 1, item.yLength ?? 1);
      cells.forEach((cellId) => occupied.add(cellId));
    });
    return occupied;
  }, [items]);
}
