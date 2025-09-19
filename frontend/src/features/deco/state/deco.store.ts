import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import type { DragSession, DecoState, PlacedItem, RoomMeta } from '@/features/deco/types/deco.types';
import type { TabId } from '@/features/game/shop/types/item';
import { buildFootprint } from '@/features/deco/utils/grid';

/**
 * 방꾸미기 MVP를 위한 전역 스토어
 * 페이지에서 최소한의 상태 유지
 */
interface StartDragOptions {
  allowedGridType?: TabId | null;
  xLength?: number;
  yLength?: number;
  footprintCellIds?: string[];
  offsetX?: number;
  offsetY?: number;
}

interface DecoActions {
  startDragFromInventory: (itemId: string, options?: StartDragOptions) => void;
  startDragFromPlaced: (placedId: string) => void;
  updateHoverCell: (cellId: string | null) => void;
  commitPlacement: (cellId: string, footprintCellIds?: string[]) => void;
  cancelDrag: () => void;
  deleteDraggedItem: () => void;
  removeItem: (id: string) => void;
  reset: () => void;
  setScale: (scale: number) => void;
}

const initialRoom: RoomMeta = { cellSize: 1, layers: ['floor', 'leftWall', 'rightWall'] };

const createDragSession = (itemId: string, overrides?: Partial<DragSession>): DragSession => ({
  itemId,
  xLength: 1,
  yLength: 1,
  hoverCellId: null,
  allowedGridType: null,
  offsetX: 0,
  offsetY: 0,
  ...overrides,
});

type DecoStore = DecoState & DecoActions;

export const decoStore = createStore<DecoStore>((set) => ({
  room: initialRoom,
  placedItems: [],
  dragSession: null,
  scale: 1,

  startDragFromInventory: (itemId, options: StartDragOptions = {}) => set(() => {
    const {
      allowedGridType = null,
      xLength = 1,
      yLength = 1,
      footprintCellIds,
      offsetX = 0,
      offsetY = 0,
    } = options;
    return {
      dragSession: createDragSession(itemId, {
        allowedGridType,
        xLength,
        yLength,
        footprintCellIds,
        offsetX,
        offsetY,
      }),
    };
  }),

  startDragFromPlaced: (placedId) => set((state) => {
    const found = state.placedItems.find((p) => p.id === placedId);
    if (!found) {
      return state;
    }

    const inferredGridType = (found.layer ?? found.cellId.split('-')[0]) as TabId;
    const resolvedFootprint =
      found.footprintCellIds && found.footprintCellIds.length > 0
        ? found.footprintCellIds
        : buildFootprint(found.cellId, found.xLength ?? 1, found.yLength ?? 1);
    const originalItem: PlacedItem = {
      ...found,
      footprintCellIds: resolvedFootprint,
    };

    return {
      placedItems: state.placedItems.filter((p) => p.id !== placedId),
      dragSession: createDragSession(found.itemId, {
        originPlacedId: found.id,
        originalItem,
        hoverCellId: found.cellId,
        allowedGridType: inferredGridType,
        xLength: found.xLength ?? 1,
        yLength: found.yLength ?? 1,
        footprintCellIds: resolvedFootprint,
        offsetX: found.offsetX ?? 0,
        offsetY: found.offsetY ?? 0,
      }),
    };
  }),

  updateHoverCell: (cellId) => set((state) => {
    if (!state.dragSession) {
      return state;
    }
    return {
      dragSession: {
        ...state.dragSession,
        hoverCellId: cellId,
      },
    };
  }),

  commitPlacement: (cellId, footprintCellIds) => set((state) => {
    if (!state.dragSession) {
      return state;
    }

    const session = state.dragSession;
    const targetGridType = cellId.split('-')[0] as TabId;
    if (session.allowedGridType && session.allowedGridType !== targetGridType) {
      return state;
    }

    const id = session.originPlacedId ?? `${session.itemId}-${Date.now()}`;
    const nextFootprint =
      (footprintCellIds && footprintCellIds.length > 0
        ? footprintCellIds
        : session.footprintCellIds) ?? undefined;
    const resolvedFootprint =
      nextFootprint && nextFootprint.length > 0
        ? nextFootprint
        : buildFootprint(cellId, session.xLength ?? 1, session.yLength ?? 1);

    const item: PlacedItem = {
      id,
      itemId: session.itemId,
      cellId,
      rotation: session.originalItem?.rotation ?? 0,
      layer: targetGridType,
      xLength: session.xLength ?? 1,
      yLength: session.yLength ?? 1,
      footprintCellIds: resolvedFootprint,
      offsetX: session.offsetX ?? 0,
      offsetY: session.offsetY ?? 0,
    };

    return {
      placedItems: [...state.placedItems, item],
      dragSession: null,
    };
  }),

  cancelDrag: () => set((state) => {
    if (!state.dragSession) {
      return state;
    }
    const { originalItem } = state.dragSession;

    return {
      placedItems: originalItem ? [...state.placedItems, originalItem] : state.placedItems,
      dragSession: null,
    };
  }),

  deleteDraggedItem: () => set((state) => {
    if (!state.dragSession) {
      return state;
    }
    return {
      dragSession: null,
    };
  }),

  removeItem: (id) => set((state) => ({
    placedItems: state.placedItems.filter((i) => i.id !== id),
  })),

  reset: () => set({
    room: initialRoom,
    placedItems: [],
    dragSession: null,
    scale: 1,
  }),

  setScale: (scale) => set({ scale }),
}));

export const useDecoStore = <T,>(selector: (state: DecoStore) => T) => useStore(decoStore, selector);
