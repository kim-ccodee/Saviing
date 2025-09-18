// Minimal stub for Inventory dependencies during basic Room bring-up
// Provides a no-op addItem to satisfy selector usage.
import { decoStore } from '@/features/deco/state/deco.store';

// Bridge Inventory's addItem to Deco placement flow.
export const useRoomStore = <T,>(selector: (state: { addItem: (item: any) => void }) => T): T => {
  const state = {
    addItem: (item: any) => {
      const id = String(item?.id ?? 'unknown');
      const xLength = Number(item?.xLength) || 1;
      const yLength = Number(item?.yLength) || 1;
      const offsetX = Number(item?.offsetX) || 0;
      const offsetY = Number(item?.offsetY) || 0;
      decoStore.getState().startDragFromInventory(id, {
        allowedGridType: null,
        xLength,
        yLength,
        offsetX,
        offsetY,
      });
    },
  };
  return selector(state);
};
