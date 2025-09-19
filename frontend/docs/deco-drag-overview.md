# Deco Drag & Placement Flow

## 배치 개편 개요
- `DecoPage`는 드래그 세션 존재 여부(`dragSession`)에 따라 제스처 허용 여부를 제어하며, 인벤토리 선택 시 허용 그리드 타입을 함께 전달합니다.
- `RoomCanvas`는 드래그의 시작/이동/종료를 직접 관리해 마우스/터치 다운 시점부터 바로 `handlePointerMove`를 호출합니다. 이미 배치된 아이템을 누르면 자동으로 해당 그리드 탭으로 전환됩니다.
- `DragPreview`는 고스트 이미지를 셀 중심에 스냅하고, 아래쪽에 배치/취소/삭제 버튼을 띄워 확정 인터랙션을 통합했습니다. 버튼 영역만 `data-deco-control="true"`로 표시해 나머지 고스트 영역에서는 자유롭게 드래그를 시작할 수 있습니다.

## 스토어 & 상태 모델
- `DragSession`에 `allowedGridType`, `hoverCellId` 등을 포함해 드래그 중인 아이템의 권한과 위치를 중앙에서 관리합니다.
- `startDragFromInventory(itemId, allowedGridType)`는 인벤토리 아이템 클릭 시 허용 그리드 정보를 세션에 저장합니다. 배치된 아이템을 다시 움직일 때도 동일한 정보를 추론해 세션에 주입합니다.
- `commitPlacement(cellId)`는 셀 prefix로 구한 `gridType`과 세션이 허용한 타입을 비교해 다른 영역으로 이동되는 것을 차단합니다. 성공 시 새 `PlacedItem`을 생성하며, 기존 ID는 유지합니다.
- `cancelDrag`는 원래 아이템이 있던 경우 되돌려 놓고, `deleteDraggedItem`은 세션만 종료해 완전 삭제 플로우를 제공합니다.

## 고스트 & UI 동작
- 드래그 고스트는 `DragPreview`에서 렌더링되며, 이미지 높이만 컨테이너 중심 정렬에 반영되도록 버튼을 절대 배치(absolute)했습니다.
- 배치 버튼은 `commitPlacement`, 취소 버튼은 `cancelDrag`, 삭제 버튼은 `deleteDraggedItem`과 연결되어 있습니다.
- 이동 중 기존 위치를 표시하기 위해 원본 이미지를 25% 투명도로 placeholder 처리했습니다.

## 제스처 및 이벤트
- `useGestures`는 `isDragging` 플래그를 받아 드래그 세션 중에는 팬/줌/휠 입력을 잠그고 세션 종료 시 다시 활성화합니다.
- 마우스/터치 이벤트는 `RoomCanvas`가 흡수해, 컨테이너 내 어디서든(버튼 제외) 드래그가 시작되면 즉시 고스트 위치가 갱신됩니다.

## 셀 검증 흐름
1. 사용자가 인벤토리 또는 배치된 아이템을 선택하면 `allowedGridType`이 포함된 세션이 생성됩니다.
2. `usePlacementController`는 포인터 위치와 가장 가까운 셀을 찾고, 해당 셀의 `gridType`이 허용된 영역이 아닌 경우 확정 배치를 거부합니다.
3. `commitPlacement`도 동일한 검사를 거쳐, 잘못된 영역으로의 저장을 근본적으로 차단합니다.