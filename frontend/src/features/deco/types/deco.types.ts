/**
 * Deco feature shared types (MVP)
 */

import type { TabId } from '@/features/game/shop/types/item';

export interface RoomMeta {
  /** Optional cell size hint if using logical grid coordinates */
  cellSize?: number;
  /** Allowed areas/layers rules placeholder for future use */
  layers?: string[];
}

export interface PlacedItem {
  id: string; // instance id
  itemId: string; // catalog id
  cellId: string; // from useGrid GridCell.id
  rotation: 0 | 90 | 180 | 270;
  layer?: string;
  xLength: number;
  yLength: number;
  footprintCellIds?: string[];
  offsetX?: number;
  offsetY?: number;
}

export interface DragSession {
  /** Catalog id of the item being positioned */
  itemId: string;
  /** If moving an existing item, keep its instance id */
  originPlacedId?: string;
  /** Original item data for cancel flows */
  originalItem?: PlacedItem;
  /** Latest hovered cell id; null when off-grid */
  hoverCellId: string | null;
  /** Allowed grid layer for placement */
  allowedGridType: TabId | null;
  /** Planned footprint size in grid cells (defaults to 1칸) */
  xLength: number;
  yLength: number;
  /** Candidate footprint in grid cells */
  footprintCellIds?: string[];
  /** Rendering offset applied on top of footprint centers */
  offsetX?: number;
  offsetY?: number;
}

export interface DecoState {
  room: RoomMeta;
  placedItems: PlacedItem[];
  dragSession: DragSession | null;
  /** Global room scale for sizing placed and ghost items */
  scale: number;
}
