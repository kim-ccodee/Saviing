import type { Item } from '@/features/game/shop/types/item';
import mouse_item from '@/assets/mouse_item.png';
import asset048 from '@/assets/asset_048.png';
import asset049 from '@/assets/asset_049.png';
import asset061 from '@/assets/asset_061.png';
import asset062 from '@/assets/asset_062.png';
import asset063 from '@/assets/asset_063.png';

export const mockInventoryItems: Item[] = [
  {
    id: 1,
    name: '쥐돌이',
    image: mouse_item,
    category: '냥이',
    description:
      '냥이가 가장 좋아하는 높은 곳이다옹!\n물건을 두기에도 완벽하고,\n뭔가 안정감이 있어서 든든하고 좋다냥!',
  },
  {
    id: 2,
    name: '벽걸이 창문',
    image: asset048,
    category: '왼쪽벽',
    description: '왼쪽 벽에 위치하는 커튼 친 창문입니다.',
  },
  {
    id: 3,
    name: '벽걸이 액자',
    image: asset049,
    category: '왼쪽벽',
    description: '왼쪽 벽에 거는 액자입니다.',
  },
  {
    id: 4,
    name: '파란틀 창문',
    image: asset061,
    category: '왼쪽벽',
    description: '왼쪽 벽에 위치하는 파란틀 창문입니다.',
  },
  {
    id: 5,
    name: '붉은틀 창문',
    image: asset062,
    category: '왼쪽벽',
    description: '왼쪽 벽에 위치하는 붉은틀 창문입니다.',
  },
  {
    id: 6,
    name: '노란틀 창문',
    image: asset063,
    category: '왼쪽벽',
    description: '왼쪽 벽에 위치하는 노란틀 창문입니다.',
  },
];