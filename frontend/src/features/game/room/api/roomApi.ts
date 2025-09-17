import { http } from '@/shared/services/api/http';
import type { PlacedItem } from '@/features/game/room/store/useRoomStore';

// """목업""" 함수 -> 레이아웃 저장 """시뮬레이션""" + 성공 응답 반환
export const mockSaveRoomLayout = async (items: PlacedItem[]): Promise<{ success: boolean }> => {
  console.log('방 레이아웃 저장 중:', items);
  // 네트워크 지연 시뮬레이션
  await new Promise(resolve => setTimeout(resolve, 500));
  // 실제 시나리오에서는 여기서 발생할 수 있는 오류 처리 (지금은 항상 성공 처리)
  return { success: true };
};

// 현재 앱이 개발 환경(development)인지 여부 확인: 개발일 때 true, 배포/운영일 때 false
const USE_MOCK = import.meta.env.MODE === 'development';


/**
 * 방 레이아웃 저장
 * @param items 저장할 배치된 아이템 목록
 */
export const saveRoomLayout = async (items: PlacedItem[]): Promise<{ success: boolean }> => {
  if (USE_MOCK) {
    return mockSaveRoomLayout(items);
  }

  // 실제 API 호출
  // 엔드포인트와 페이로드 구조는 백엔드 API에 따라 달라짐.
  const response = await http.post('/v1/game/room/{roomId}', { items });
  return response.body!;
};
