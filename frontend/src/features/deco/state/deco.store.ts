import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import type { DecoMode, DecoState, PlacedItem, RoomMeta } from '@/features/deco/types/deco.types';

/**
 * Global store for Deco MVP.
 * Holds minimal state needed across the page.
 */
interface DecoActions {
  setMode: (mode: DecoMode) => void;
  setSelectedItemId: (id: string | null) => void;
  setMovingPlacedId: (id: string | null) => void;
  placeItem: (item: PlacedItem) => void;
  removeItem: (id: string) => void;
  reset: () => void;
  beginMoveFromInventory: (itemId: string) => void;
  beginMovePlaced: (placedId: string) => void;
  commitMove: (cellId: string) => void;
  setScale: (scale: number) => void;
  setGhostCell: (cellId: string | null) => void;
  showDialog: (message: string) => void;
  hideDialog: () => void;
}

const initialRoom: RoomMeta = { cellSize: 1, layers: ['floor', 'leftWall', 'rightWall'] };

type DecoStore = DecoState & DecoActions;

export const decoStore = createStore<DecoStore>((set) => ({
  room: initialRoom,
  placedItems: [],
  mode: 'idle',
  selectedItemId: null,
  movingPlacedId: null,
  scale: 1,
  ghostCellId: null,
  lastCellByItemId: {},
  dialog: { open: false, message: '' },

  setMode: (mode) => set({ mode }),
  setSelectedItemId: (id) => set({ selectedItemId: id }),
  setMovingPlacedId: (id) => set({ movingPlacedId: id }),
  placeItem: (item) => set((state) => ({ placedItems: [...state.placedItems, item] })),
  removeItem: (id) => set((state) => ({ placedItems: state.placedItems.filter((i) => i.id !== id) })),
  reset: () => set({ room: initialRoom, placedItems: [], mode: 'idle', selectedItemId: null, movingPlacedId: null, ghostCellId: null, lastCellByItemId: {} }),
  beginMoveFromInventory: (itemId) => set((state) => ({
    mode: 'move',
    selectedItemId: itemId,
    movingPlacedId: null,
    ghostCellId: state.lastCellByItemId[itemId] ?? null,
  })),
  beginMovePlaced: (placedId) => set((state) => {
    const found = state.placedItems.find((p) => p.id === placedId);
    if (!found) return state;
    return {
      mode: 'move',
      selectedItemId: found.itemId,
      movingPlacedId: found.id,
      placedItems: state.placedItems.filter((p) => p.id !== placedId),
      ghostCellId: found.cellId,
    };
  }),
  commitMove: (cellId) => set((state) => {
    if (!state.selectedItemId) return state;
    const id = state.movingPlacedId ?? `${state.selectedItemId}-${Date.now()}`;
    const item: PlacedItem = { id, itemId: state.selectedItemId, cellId, rotation: 0 };
    return {
      placedItems: [...state.placedItems, item],
      mode: 'idle',
      selectedItemId: null,
      movingPlacedId: null,
      ghostCellId: null,
      lastCellByItemId: { ...state.lastCellByItemId, [item.itemId]: cellId },
    };
  }),
  setScale: (scale) => set({ scale }),
  setGhostCell: (cellId) => set({ ghostCellId: cellId }),
  showDialog: (message) => set({ dialog: { open: true, message } }),
  hideDialog: () => set({ dialog: { open: false, message: '' } }),
}));

export const useDecoStore = <T,>(selector: (state: DecoStore) => T) => useStore(decoStore, selector);
