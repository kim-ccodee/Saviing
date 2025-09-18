// Minimal stub for Inventory dependencies during basic Room bring-up
// Provides a no-op addItem to satisfy selector usage.
import { decoStore } from '@/features/deco/state/deco.store';

// Bridge Inventory's addItem to Deco placement flow.
export const useRoomStore = <T,>(selector: (state: { addItem: (item: any) => void }) => T): T => {
  const state = {
    addItem: (item: any) => {
      const id = String(item?.id ?? 'unknown');
      const { mode, showDialog, beginMoveFromInventory } = decoStore.getState() as any;
      if (mode === 'move') {
        showDialog('배치 중에는 인벤토리를 사용할 수 없습니다.');
        return;
      }
      beginMoveFromInventory(id);
    },
  };
  return selector(state);
};
