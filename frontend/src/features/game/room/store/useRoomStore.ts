import { create } from 'zustand';
import type { Item } from 'src/features/game/shop/types/item';

// 방에 배치된 아이템의 타입. 기존 아이템 정보에 위치(x, y)와 고유 ID 추가
export interface PlacedItem extends Item {
  instanceId: number; // 각 아이템 인스턴스를 구별하기 위한 고유 ID
  x: number;
  y: number;
  gridType: GridType; // 아이템이 속한 영역
}

// 방 상태 관리를 위한 인터페이스
import type { GridCell, GridType } from 'src/features/game/room/hooks/useGrid';

interface RoomState {
  placedItems: PlacedItem[]; // 현재 방에 배치된 아이템 목록
  draggedItemInstanceId: number | null; // 현재 드래그 중인 아이템의 ID
  highlightedCellIds: string[]; // 하이라이트된 그리드 셀 ID 목록
  gridCells: GridCell[]; // useGrid에서 생성된 그리드 셀 목록
  addItem: (item: Item) => void;
  removeItem: (instanceId: number) => void;
  updateItemPosition: (instanceId: number, x: number, y: number) => void; // 셀 단위 이동
  setDraggedItem: (instanceId: number | null) => void; // 드래그 아이템 설정
  setHighlightedCells: (ids: string[]) => void; // 하이라이트 셀 설정
  setGridCells: (cells: GridCell[]) => void; // 그리드 셀 설정
}

/**
 * 방 꾸미기 상태를 전역으로 관리하는 Zustand 스토어
 */
export const useRoomStore = create<RoomState>(set => ({
  placedItems: [], 
  draggedItemInstanceId: null,
  highlightedCellIds: [],
  gridCells: [], // 초기에는 빈 배열
  setGridCells: cells => set({ gridCells: cells }),

  // 인벤토리에서 아이템을 선택하여 방에 추가
  addItem: item =>
    set(state => {
      const categoryToGridType: Record<string, GridType> = {
        '냥이': 'floor',
        '왼쪽벽': 'leftWall',
        '오른쪽벽': 'rightWall',
        '바닥': 'floor',
      };

      const targetGridType = categoryToGridType[item.category] || 'floor';
      // 1. 해당 gridType의 모든 셀 모으기
      const targetCells = state.gridCells.filter(cell => cell.gridType === targetGridType);

      // fallback 좌표 (실패하거나 동작하지 않을 때 기본 위치 값)
      let initialX = 175;
      let initialY = 185;

      if (targetCells.length > 0) {
        // 2. 해당 영역의 중심에 가장 가까운 셀 선택
        const avgX = targetCells.reduce((sum, c) => sum + c.center.x, 0) / targetCells.length;
        const avgY = targetCells.reduce((sum, c) => sum + c.center.y, 0) / targetCells.length;
        let bestCell = targetCells[0];
        let minDist = Infinity;
        for (const cell of targetCells) {
          const d = Math.hypot(cell.center.x - avgX, cell.center.y - avgY);
          if (d < minDist) {
            minDist = d;
            bestCell = cell;
          }
        }

        initialX = bestCell.center.x;
        initialY = bestCell.center.y;
      }

      const newItem: PlacedItem = {
        ...item,
        instanceId: Date.now(), // 임시로 현재 시간을 고유 ID로 사용
        x: initialX,
        y: initialY,
        gridType: targetGridType, // 어떤 영역에 속한 아이템인지 저장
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

  // 드래그하여 아이템의 위치를 업데이트 (그리드 셀 단위 + 같은 영역만 허용)
  updateItemPosition: (instanceId, cellId) =>
    set(state => {
      const targetItem = state.placedItems.find(
        i => i.instanceId === instanceId,
      );
      const targetCell = state.gridCells.find(c => c.id === cellId);

      if (!targetItem || !targetCell) {return state;}
      if (targetCell.gridType !== targetItem.gridType) {return state;} // 다른 영역으로 이동 불가

      return {
        placedItems: state.placedItems.map(item =>
          item.instanceId === instanceId
            ? { ...item, x: targetCell.center.x, y: targetCell.center.y }
            : item,
        ),
      };
    }),

  // 드래그할 아이템 설정 (ID 또는 null)
  setDraggedItem: instanceId => set({ draggedItemInstanceId: instanceId }),

  // 하이라이트할 셀 설정
  setHighlightedCells: ids => set({ highlightedCellIds: ids }),
}));
