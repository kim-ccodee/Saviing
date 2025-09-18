import type { GridType } from '@/features/game/room/hooks/useGrid';

export interface Item {
  id: number;
  name: string;
  image: string;
  category: Tab;
  description: string;
  /** 가로/세로로 몇 개의 그리드 셀을 차지하는지 (기본 1칸) */
  xLength: number;
  yLength: number;
  /** 방 배경(372x327) 기준 중심에서 얼마나 이동해야 하는지(px 단위 오프셋) */
  offsetX: number;
  offsetY: number;
}

// 탭/카테고리 상수 및 타입 -> 2가지 경우 가능(외부에서 가져온 벽/바닥 등 구조 | pet이라는 문자열)
export type TabId = GridType | 'pet';

export interface TabInfo {
  id: TabId;
  name: string;
}

// 배열 및 객체 속성 수정할 수 없도록 readonly 부여
export const TABS: readonly TabInfo[] = [
  { id: 'pet', name: '냥이' },
  { id: 'leftWall', name: '왼쪽벽' },
  { id: 'rightWall', name: '오른쪽벽' },
  { id: 'floor', name: '바닥' },
] as const;

// Tab 타입은 TABS 배열에 있는 name들 중 하나임
export type Tab = (typeof TABS)[number]['name'];
