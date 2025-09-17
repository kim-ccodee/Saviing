// Minimal stub for Inventory dependencies during basic Room bring-up
// Provides a no-op addItem to satisfy selector usage.
export const useRoomStore = <T = any>(selector?: (state: { addItem: (item: any) => void }) => T): T | { addItem: (item: any) => void } => {
  const state = { addItem: (_item: any) => {} };
  // @ts-ignore - allow returning either selected slice or full state
  return selector ? selector(state) : state;
};

