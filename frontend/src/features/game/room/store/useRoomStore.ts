import { create } from 'zustand';
import type { Item } from 'src/features/game/shop/types/item';

// 방에 배치된 아이템의 타입. 기존 아이템 정보에 위치(x, y)와 고유 ID 추가
export interface PlacedItem extends Item {
  instanceId: number; // 각 아이템 인스턴스를 구별하기 위한 고유 ID
  x: number;
  y: number;
}

// 방 상태 관리를 위한 인터페이스
interface RoomState {
  placedItems: PlacedItem[];
  draggedItemInstanceId: number | null; // 현재 드래그 중인 아이템의 ID
  highlightedCellIds: string[]; // 하이라이트된 그리드 셀 ID 목록
  addItem: (item: Item) => void;
  removeItem: (instanceId: number) => void;
  updateItemPosition: (instanceId: number, x: number, y: number) => void;
  setDraggedItem: (instanceId: number | null) => void; // 드래그 아이템 설정
  setHighlightedCells: (ids: string[]) => void; // 하이라이트 셀 설정
}

/**
 * 방 꾸미기 상태를 전역으로 관리하는 Zustand 스토어
 */
export const useRoomStore = create<RoomState>(set => ({
  placedItems: [], // 현재 방에 배치된 아이템 목록
  draggedItemInstanceId: null,
  highlightedCellIds: [],

  // 인벤토리에서 아이템을 선택하여 방에 추가
  addItem: item =>
    set(state => {
      const newItem: PlacedItem = {
        ...item,
        instanceId: Date.now(), // 임시로 현재 시간을 고유 ID로 사용
        x: 250, // 초기 위치 (중앙)
        y: 250,
      };
      return { placedItems: [...state.placedItems, newItem] };
    }),

  // 방에 배치된 아이템 제거
  removeItem: instanceId =>
    set(state => ({
      placedItems: state.placedItems.filter(
        item => item.instanceId !== instanceId,
      ),
    })),

  // 드래그하여 아이템의 위치를 업데이트
  updateItemPosition: (instanceId, x, y) =>
    set(state => ({
      placedItems: state.placedItems.map(item =>
        item.instanceId === instanceId ? { ...item, x, y } : item,
      ),
    })),

  // 드래그할 아이템 설정 (ID 또는 null)
  setDraggedItem: instanceId => set({ draggedItemInstanceId: instanceId }),

  // 하이라이트할 셀 설정
  setHighlightedCells: ids => set({ highlightedCellIds: ids }),
}));
""
