import { useMemo } from 'react';
import type { PlacedItem } from '@/features/deco/types/deco.types';

/**
 * Build a Set of occupied cell ids from placed items.
 */
export function useOccupancyMap(items: PlacedItem[]) {
  return useMemo(() => new Set(items.map(i => i.cellId)), [items]);
}

