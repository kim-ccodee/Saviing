import type { GridCell } from '@/features/game/room/hooks/useGrid';

/**
 * Find the nearest GridCell by Euclidean distance to a pixel point.
 */
export function findNearestCell(cells: GridCell[], px: number, py: number): GridCell | null {
  if (!cells.length) return null;
  let nearest: GridCell | null = null;
  let minD = Number.POSITIVE_INFINITY;
  for (const c of cells) {
    const dx = c.center.x - px;
    const dy = c.center.y - py;
    const d = dx * dx + dy * dy;
    if (d < minD) {
      minD = d;
      nearest = c;
    }
  }
  return nearest;
}

/**
 * Simple occupancy check using GridCell.id set.
 */
export function isCellFree(occupied: Set<string>, cellId: string): boolean {
  return !occupied.has(cellId);
}

