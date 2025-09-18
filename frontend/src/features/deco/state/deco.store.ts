import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import type { DragSession, DecoState, PlacedItem, RoomMeta } from '@/features/deco/types/deco.types';
import type { TabId } from '@/features/game/shop/types/item';

/**
 * 방꾸미기 MVP를 위한 전역 스토어
 * 페이지에서 최소한의 상태 유지
 */
interface DecoActions {
  startDragFromInventory: (itemId: string, allowedGridType?: TabId | null) => void;
  startDragFromPlaced: (placedId: string) => void;
  updateHoverCell: (cellId: string | null) => void;
  commitPlacement: (cellId: string) => void;
  cancelDrag: () => void;
  deleteDraggedItem: () => void;
  removeItem: (id: string) => void;
  reset: () => void;
  setScale: (scale: number) => void;
}

const initialRoom: RoomMeta = { cellSize: 1, layers: ['floor', 'leftWall', 'rightWall'] };

const createDragSession = (itemId: string, overrides?: Partial<DragSession>): DragSession => ({
  itemId,
  hoverCellId: null,
  allowedGridType: null,
  ...overrides,
});

type DecoStore = DecoState & DecoActions;

export const decoStore = createStore<DecoStore>((set) => ({
  room: initialRoom,
  placedItems: [],
  dragSession: null,
  scale: 1,

  startDragFromInventory: (itemId, allowedGridType = null) => set(() => ({
    dragSession: createDragSession(itemId, { allowedGridType }),
  })),

  startDragFromPlaced: (placedId) => set((state) => {
    const found = state.placedItems.find((p) => p.id === placedId);
    if (!found) return state;

    const inferredGridType = (found.layer ?? found.cellId.split('-')[0]) as TabId;

    return {
      placedItems: state.placedItems.filter((p) => p.id !== placedId),
      dragSession: createDragSession(found.itemId, {
        originPlacedId: found.id,
        originalItem: found,
        hoverCellId: found.cellId,
        allowedGridType: inferredGridType,
      }),
    };
  }),

  updateHoverCell: (cellId) => set((state) => {
    if (!state.dragSession) return state;
    return {
      dragSession: {
        ...state.dragSession,
        hoverCellId: cellId,
      },
    };
  }),

  commitPlacement: (cellId) => set((state) => {
    if (!state.dragSession) return state;

    const session = state.dragSession;
    const targetGridType = cellId.split('-')[0] as TabId;
    if (session.allowedGridType && session.allowedGridType !== targetGridType) {
      return state;
    }

    const id = session.originPlacedId ?? `${session.itemId}-${Date.now()}`;
    const item: PlacedItem = {
      id,
      itemId: session.itemId,
      cellId,
      rotation: session.originalItem?.rotation ?? 0,
      layer: targetGridType,
    };

    return {
      placedItems: [...state.placedItems, item],
      dragSession: null,
    };
  }),

  cancelDrag: () => set((state) => {
    if (!state.dragSession) return state;
    const { originalItem } = state.dragSession;

    return {
      placedItems: originalItem ? [...state.placedItems, originalItem] : state.placedItems,
      dragSession: null,
    };
  }),

  deleteDraggedItem: () => set((state) => {
    if (!state.dragSession) return state;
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
