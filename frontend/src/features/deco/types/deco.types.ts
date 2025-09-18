/**
 * Deco feature shared types (MVP)
 */

export type DecoMode = 'idle' | 'move' | 'delete';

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
}

export interface DecoState {
  room: RoomMeta;
  placedItems: PlacedItem[];
  mode: DecoMode;
  /** Currently moving item image source by catalog id */
  selectedItemId: string | null; // inventory catalog id
  /** If moving an existing placed item, preserve its instance id */
  movingPlacedId: string | null;
  /** Global room scale for sizing placed and ghost items */
  scale: number;
  /** Current ghost cell id while moving */
  ghostCellId: string | null;
  /** Remembers last placed cell per catalog itemId */
  lastCellByItemId: Record<string, string>;
  /** 전역 다이얼로그 상태 */
  dialog: { open: boolean; message: string };
}
