// Minimal stub for Inventory dependencies during basic Room bring-up
// Provides a no-op addItem to satisfy selector usage.
import { decoStore } from '@/features/deco/state/deco.store';

// Bridge Inventory's addItem to Deco placement flow.
export const useRoomStore = <T,>(selector: (state: { addItem: (item: any) => void }) => T): T => {
  const state = {
    addItem: (item: any) => {
      const id = String(item?.id ?? 'unknown');
      decoStore.getState().startDragFromInventory(id, null);
    },
  };
  return selector(state);
};
