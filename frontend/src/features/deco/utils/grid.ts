import type { GridCell, GridType } from '@/features/game/room/hooks/useGrid';

interface ParsedCellId {
  gridType: GridType;
  col: number;
  row: number;
}

export const parseCellId = (cellId: string): ParsedCellId | null => {
  const parts = cellId.split('-');
  if (parts.length !== 3) {
    return null;
  }
  const [gridType, colRaw, rowRaw] = parts;
  const col = Number.parseInt(colRaw, 10);
  const row = Number.parseInt(rowRaw, 10);
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return null;
  }
  return { gridType: gridType as GridType, col, row };
};

export const buildFootprint = (cellId: string, xLength: number, yLength: number): string[] => {
  const parsed = parseCellId(cellId);
  if (!parsed) {
    return [];
  }
  const { gridType, col, row } = parsed;
  const footprint: string[] = [];
  const safeX = Math.max(1, Math.floor(xLength) || 1);
  const safeY = Math.max(1, Math.floor(yLength) || 1);
  for (let dx = 0; dx < safeX; dx += 1) {
    for (let dy = 0; dy < safeY; dy += 1) {
      footprint.push(`${gridType}-${col + dx}-${row + dy}`);
    }
  }
  return footprint;
};

/**
 * Find the nearest GridCell by Euclidean distance to a pixel point.
 */
export const findNearestCell = (cells: GridCell[], px: number, py: number): GridCell | null => {
  if (!cells.length) {
    return null;
  }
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
};

/**
 * Simple occupancy check using GridCell.id set.
 */
export const isCellFree = (occupied: Set<string>, cellId: string): boolean => {
  return !occupied.has(cellId);
};
