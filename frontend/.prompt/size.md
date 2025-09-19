## Phase 1 – 메타데이터와 기본 데이터
- [x] `src/features/game/shop/types/item.ts`의 `Item` 인터페이스에 `xLength`, `yLength` 필드를 추가하고 기본값은 1칸임을 주석으로 남긴다.
- [x] `src/features/deco/types/deco.types.ts`의 `PlacedItem`, `DragSession` 인터페이스에 동일 필드를 추가하고 기본값 1을 가정한다.
- [x] `src/features/game/shop/mocks/inventoryMockData.ts` 목업 아이템에 새 필드를 채워준다(초기에는 모두 1로 설정하고, 향후 조정 여부를 TODO로 남긴다).
- [x] `src/features/deco/state/deco.store.ts`의 `createDragSession` 기본값과 관련 액션(`startDragFromInventory`, `startDragFromPlaced`, `commitPlacement`)에서 길이 정보를 주입하고 유지하도록 갱신한다.
- [x] `src/features/deco/components/DecoPage.tsx` 등에서 `startDragFromInventory` 호출 시 길이 값을 전달하도록 준비한다.
- [x] 타입 변경 후 `tsc --noEmit` 또는 `bun run lint`를 실행해 기본 타입 에러가 없는지 확인한다(ESLint 미설치 시 스킵 사유 기록).

## Phase 2 – 배치 로직
- [x] `src/features/deco/utils/grid.ts`에 셀 id를 파싱/재조합하는 헬퍼와 `buildFootprint(cellId, xLen, yLen)` 함수를 추가해 anchor 기준으로 필요한 셀 id 목록을 계산한다.
- [x] `usePlacementController`에서 포인터 이동 시 anchor 셀을 찾은 뒤 해당 헬퍼로 footprint id 목록을 생성하고, 현재 그리드에 모두 존재하는지(경계 밖 여부) 확인한다.
- [x] footprint에 포함된 각 셀 id가 이미 배치된 아이템과 겹치지 않는지 `placedItems`를 통해 검사하고, 유효 여부를 상태로 보관한다.
- [x] 고스트 상태를 `ghostCellId` 뿐 아니라 `footprintIds`, `isValid`(또는 유사 플래그)로 확장해 후속 단계에서 하이라이트와 배치 확정 로직이 활용하도록 한다.
- [x] `commitPlacement` 호출 조건을 footprint 유효성 검증을 기반으로 변경하고, 필요 시 footprint에 해당하는 그리드 셀 객체 목록(또는 id 목록)을 반환/전달할 수 있는 형태로 준비한다.

## Phase 3 – 스토어 및 저장
- [x] 확정된 footprint(셀 ID 배열)를 각 배치 아이템과 함께 저장해 겹침 검사를 빠르게 수행한다.
- [x] 삭제/취소 시 footprint 전체 셀을 `occupiedCellIds` 등 점유 추적 구조에서 해제한다.
- [x] 기존 데이터와 호환을 위해 길이 정보가 없으면 기본값 1을 적용하는 방어 로직을 둔다.

## Phase 4 – 렌더링 및 피드백
- [x] 고스트 하이라이트가 footprint 전부를 칠해 실제 배치 영역과 일치하도록 한다.
- [x] 드래그 프리뷰 이미지의 오프셋/스케일을 조정해 다셀 아이템이 footprint 중심에 오도록 한다.
- [x] 상태를 다시 불러와도 배치된 아이템이 올바른 앵커와 footprint로 렌더되는지 확인한다.

## Phase 5 – QA
- [ ] 다양한 크기의 아이템 드래그를 수동으로 테스트해 무효 드롭이 차단되고 하이라이트가 정상 해제되는지 확인한다.
- [ ] 저장/로드 또는 되돌리기 흐름을 점검해 footprint가 지속되는지 검증한다.
