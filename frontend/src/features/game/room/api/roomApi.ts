import { http } from '@/shared/services/api/http';
import type { PlacedItem } from '../store/useRoomStore';

// 현재는 목업 함수입니다.
// 레이아웃 저장을 시뮬레이션하고 성공 응답을 반환합니다.
export const mockSaveRoomLayout = async (items: PlacedItem[]): Promise<{ success: boolean }> => {
  console.log('방 레이아웃 저장 중:', items);
  // 네트워크 지연 시뮬레이션
  await new Promise(resolve => setTimeout(resolve, 500));
  // 실제 시나리오에서는 여기서 발생할 수 있는 오류를 처리합니다.
  return { success: true };
};


const USE_MOCK = import.meta.env.MODE === 'development';

/**
 * 방 레이아웃을 저장합니다.
 * @param items 저장할 배치된 아이템 목록입니다.
 */
export const saveRoomLayout = async (items: PlacedItem[]): Promise<{ success: boolean }> => {
  if (USE_MOCK) {
    return mockSaveRoomLayout(items);
  }

  // 실제 API 호출
  // 엔드포인트와 페이로드 구조는 백엔드 API에 따라 달라집니다.
  const response = await http.post('/v1/game/room/layout', { items });
  return response.body!;
};
