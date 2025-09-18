import type { Item } from '@/features/game/shop/types/item';
import mouse_item from '@/assets/mouse_item.png';

import left_asset048 from '@/assets/left_asset_048.png';
import left_asset049 from '@/assets/left_asset_049.png';
import left_asset061 from '@/assets/left_asset_061.png';
import left_asset062 from '@/assets/left_asset_062.png';
import left_asset063 from '@/assets/left_asset_063.png';

import right_asset001 from '@/assets/right_asset_001.png';
import right_asset002 from '@/assets/right_asset_002.png';
import right_asset003 from '@/assets/right_asset_003.png';
import right_asset029 from '@/assets/right_asset_029.png';
import right_asset043 from '@/assets/right_asset_043.png';

import bottom_asset033 from '@/assets/bottom_asset_033.png';
import bottom_asset079 from '@/assets/bottom_asset_079.png';


export const mockInventoryItems: Item[] = [
  // TODO: 실제 자산 크기를 확인한 뒤 xLength/yLength 값을 조정한다.
  // 냥이
  {
    id: 1,
    name: '쥐돌이',
    image: mouse_item,
    category: '냥이',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: 0,
    description:
      '냥이가 가장 좋아하는 높은 곳이다옹!\n물건을 두기에도 완벽하고,\n뭔가 안정감이 있어서 든든하고 좋다냥!',
  },
  // 왼쪽벽
  {
    id: 2,
    name: '벽걸이 창문',
    image: left_asset048,
    category: '왼쪽벽',
    xLength: 2,
    yLength: 3,
    offsetX: 0,
    offsetY: 5,
    description: '왼쪽 벽에 위치하는 커튼 친 창문입니다.',
  },
  {
    id: 3,
    name: '벽걸이 액자',
    image: left_asset049,
    category: '왼쪽벽',
    xLength: 2,
    yLength: 3,
    offsetX: 0,
    offsetY: 5,
    description: '왼쪽 벽에 거는 액자입니다.',
  },
  {
    id: 4,
    name: '파란틀 창문',
    image: left_asset061,
    category: '왼쪽벽',
    xLength: 5,
    yLength: 6,
    offsetX: 0,
    offsetY: 8,
    description: '왼쪽 벽에 위치하는 파란틀 창문입니다.',
  },
  {
    id: 5,
    name: '붉은틀 창문',
    image: left_asset062,
    category: '왼쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -64.427,
    description: '왼쪽 벽에 위치하는 붉은틀 창문입니다.',
  },
  {
    id: 6,
    name: '노란틀 창문',
    image: left_asset063,
    category: '왼쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -64.427,
    description: '왼쪽 벽에 위치하는 노란틀 창문입니다.',
  },
  // 오른쪽벽
  {
    id: 7,
    name: '흰틀 창문',
    image: right_asset001,
    category: '오른쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -41.829,
    description: '오른쪽 벽에 위치하는 흰틀 창문입니다.',
  },
  {
    id: 8,
    name: '갈색틀 창문',
    image: right_asset002,
    category: '오른쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -41.829,
    description: '오른쪽 벽에 위치하는 갈색틀 창문입니다.',
  },
  {
    id: 9,
    name: '보라틀 창문',
    image: right_asset003,
    category: '오른쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -56.329,
    description: '오른쪽 벽에 위치하는 보라틀 창문입니다.',
  },
  {
    id: 10,
    name: '초록틀 창문',
    image: right_asset029,
    category: '오른쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -56.329,
    description: '오른쪽 벽에 위치하는 초록틀 창문입니다.',
  },
  {
    id: 11,
    name: '화분 그림',
    image: right_asset043,
    category: '오른쪽벽',
    xLength: 1,
    yLength: 1,
    offsetX: 0,
    offsetY: -39.329,
    description: '오른쪽 벽에 위치하는 화분 그림 액자입니다.',
  },
  // 바닥
  {
    id: 12,
    name: '파란 방석',
    image: bottom_asset033,
    category: '바닥',
    xLength: 1,
    yLength: 1,
    offsetX: 10.114,
    offsetY: -37.233,
    description: '바닥에 위치하는 파란 방석입니다.',
  },
  {
    id: 13,
    name: '파란그릇 사료',
    image: bottom_asset079,
    category: '바닥',
    xLength: 1,
    yLength: 1,
    offsetX: 10.114,
    offsetY: -14.733,
    description: '바닥에 위치하는 파란그릇에 담긴 사료입니다.',
  },
  
];
