Phase 1 – 상태 모델 정리
- [x] 기존 `deco.store` 사용처 조사: `mode`, `movingPlacedId`, `beginMovePlaced`, `setMode` 등을 참조하는 컴포넌트를 모두 파악해 영향 범위 문서화.
- [x] 드래그 세션 타입 설계: `DragSession = { itemId: string; originPlacedId?: string; hoverCellId?: string } | null`과 같이 명확한 형태를 결정하고 관련 타입(`DecoState`, `PlacedItem`)을 업데이트.
- [x] 새로운 상태 필드 추가 및 초기화: `dragSession`, `scale`, `placedItems` 초기값 재검토 후 `createStore` 정의 수정.
- [x] 액션 재정의: `startDragFromInventory`, `startDragFromPlaced`, `updateHoverCell`, `commitPlacement`, `cancelDrag` 등 필요한 메서드 시그니처와 동작을 순서도로 정리.
- [x] 기존 액션 호출부 리팩터링 계획 수립: 각 컴포넌트에서 새 액션을 어떻게 호출할지, 불필요해지는 로직(모드 전환 등)을 무엇으로 대체할지 정리.
- [x] `reset`/`save` 플로우 점검: 저장 모달과 초기화 기능이 `dragSession`과 `placedItems`를 정상적으로 처리하도록 시나리오 별 체크리스트 작성.

Phase 2 – 제스처 & 드래그 기반 구축
- [x] `useGestures` 시그니처 확장 설계: `isDragging`과 `onDragStateChange`를 옵션으로 받아 드래그 중에는 팬/줌/휠 이벤트를 무시하고, 세션이 끝나면 원래 동작을 복원하도록 로직 다이어그램 작성.
- [x] `DecoPage`에서 드래그 세션 여부를 감지해 `useGestures`에 전달할 `isDragging` 값을 관리하고, 마우스 다운/업·터치 이벤트에서 세션 전환을 어떻게 트리거할지 UX 플로우 정의.
- [x] `RoomCanvas`에 드래그 시작/이동/종료 핸들러 뼈대를 추가해, 마우스 버튼을 누른 순간부터 이동 거리를 추적하고 세션이 유효할 때만 `handlePointerMove`를 호출하도록 이벤트 흐름 정리.
- [x] 드래그 중 `findNearestCell` 호출 빈도와 퍼포먼스를 고려해 `requestAnimationFrame` 기반 스로틀 혹은 단순 onMove 호출 여부를 결정하고, `hoverCellId` 업데이트 경로(스토어 → 캔버스)를 문서화.
- [x] 터치 디바이스 지원 시나리오(멀티 터치 줌과 단일 드래그 충돌)를 검토해, 드래그 세션 중에는 핀치 줌을 차단하고 손가락을 떼면 세션을 종료하는 규칙을 명시.

Phase 3 – 캔버스 렌더링 개편
- [x] `dragSession`을 기반으로 고스트 아이템 위치를 계산하는 전용 컴포넌트(예: `DragPreview`) 설계: 셀 중심 좌표와 이미지, 확대 배율을 받아 스냅된 미리보기를 렌더링.
- [x] 고스트 근처에 떠 있는 컨트롤 UI(“배치”, “삭제”)를 위한 레이어 컴포넌트 정의: 버튼이 항상 캔버스 상단에 떠 있고, 셀 좌표 → 화면 좌표 변환 방식 문서화.
- [x] 컨트롤 UI의 클릭 이벤트가 캔버스 전체에 전파되지 않도록 `stopPropagation`/`preventDefault` 전략 결정, 버튼 hover/active 스타일 및 모바일 영역 배치 규칙 작성.
- [x] 고스트·컨트롤을 렌더링하는 조건식(드래그 세션 + 유효한 `hoverCellId`)과 배치/삭제 클릭 시 스토어 액션(`commitPlacement`, `cancelDrag`) 호출 흐름을 명확히 정의.
- [x] 이미 배치된 아이템을 드래그 중일 때 원래 위치에 투명 placeholder를 보여줄지, 또는 outline만 표시할지 등 UX 보조 요소 여부를 결정.

Phase 4 – 배치 & 상태 반영 로직
- [x] “배치” 동작 구현: 유효한 `hoverCellId`와 허용 그리드인지 검증 후 `placedItems` 업데이트, 드래그 세션 초기화.
- [x] “삭제” 동작 구현: 드래그 세션 취소 또는 삭제 액션으로 초기 상태로 복원.
- [x] 기존에 배치된 아이템도 새로운 세션으로 이동할 수 있도록 시작 시 기존 항목을 제거하고 확정 시 재등록.

Phase 5 – UI 다듬기 & 회귀 점검
- [ ] 사용하지 않게 된 툴바 모드 버튼 제거; 저장 버튼은 유지 또는 적절한 위치로 이동.
- [ ] 커서 스타일, 줌/팬 복귀, 셀 하이라이트 등 시각적 동작을 새로운 플로우에 맞춰 점검.
- [ ] 신규 배치, 취소, 기존 아이템 이동 등 엔드 투 엔드 시나리오를 수행해 상태 일관성 확인.
