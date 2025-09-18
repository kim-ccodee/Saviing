// **실제 컴포넌트 및 로직을 구현하는 파일**

import backButton from '@/assets/game_button/backButton.png';
import storeButton from '@/assets/game_button/storeButton.png';
import Coin from '@/features/game/shared/components/Coin';
import GameBackground from '@/features/game/shared/components/GameBackground';
import { PAGE_PATH } from '@/shared/constants/path';
import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGestures } from '@/features/game/room/hooks/useGestures';
import { useDecoStore } from '@/features/deco/state/deco.store';
import { TABS, type Item, type TabId } from '@/features/game/shop/types/item';
import RoomCanvas from '@/features/deco/components/RoomCanvas/RoomCanvas';
import InventoryPanel from '@/features/deco/components/InventoryPanel';
import Toolbar from '@/features/deco/components/Toolbar';
import { SaveModal } from '@/features/game/room/components/SaveModal';
import { PlacementBlockedModal } from '@/features/deco/components/PlacementBlockedModal';

const DecoPage = () => {
  const navigate = useNavigate();
  const [gridType, setGridType] = useState<TabId | null>(null);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isPlacementBlockedOpen, setIsPlacementBlockedOpen] = useState(false);

  // 제스처
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragSession = useDecoStore((s) => s.dragSession);
  const panEnabled = !dragSession;
  const { scale, position } = useGestures({
    containerRef,
    targetRef: imageRef,
    panEnabled,
    zoomEnabled: panEnabled,
    isDragging: Boolean(dragSession),
  });

  // 전역 deco store에 스케일 동기화 -> 아이템 크기 자동 조절
  const setScale = useDecoStore((s) => s.setScale);
  useEffect(() => {
    setScale(scale);
  }, [scale, setScale]);

  const startDragFromInventory = useDecoStore((s) => s.startDragFromInventory);
  const cancelDrag = useDecoStore((s) => s.cancelDrag);

  // 영역 카테고리(왼쪽벽 등) 변경 시, 활성화된 드래그 세션 초기화
  useEffect(() => {
    cancelDrag();
  }, [gridType, cancelDrag]);

  const handlePlacementBlocked = useCallback(() => {
    cancelDrag();
    setIsPlacementBlockedOpen(true);
  }, [cancelDrag]);

  const closePlacementBlockedModal = useCallback(() => {
    setIsPlacementBlockedOpen(false);
  }, []);

  const handleItemSelect = (item: Item) => {
    setIsPlacementBlockedOpen(false);
    const tabInfo = TABS.find((tab) => tab.name === item.category);
    const targetGrid = tabInfo?.id ?? null;
    if (targetGrid) {
      setGridType(targetGrid);
    }
    startDragFromInventory(String(item.id), {
      allowedGridType: targetGrid,
      xLength: item.xLength,
      yLength: item.yLength,
      offsetX: item.offsetX,
      offsetY: item.offsetY,
    });
  };

  const openSaveModal = () => setIsSaveModalOpen(true);
  const closeSaveModal = () => setIsSaveModalOpen(false);
  const handleSave = () => {
    console.log('Saving...');
    closeSaveModal();
  };

  return (
    <div className="game relative flex h-screen flex-col overflow-hidden font-galmuri">
      <GameBackground />

      <div className="relative z-10 flex h-full flex-col">
        {/* 게임 Header */}
        <div className="relative z-10 mt-4 flex items-center justify-between p-4">
          <button
            onClick={() => navigate(PAGE_PATH.GAME)}
            className="cursor-pointer rounded-full bg-transparent p-0 focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90"
          >
            <img src={backButton} alt="back" className="h-10 w-10" />
          </button>
          <Coin />
          <button
            onClick={() => navigate(PAGE_PATH.SHOP)}
            className="cursor-pointer rounded-full bg-transparent p-0 focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90"
          >
            <img src={storeButton} alt="store" className="h-10 w-10" />
          </button>
        </div>

        {/* 툴바 */}
        <div className="relative z-10">
          <Toolbar onSaveClick={openSaveModal} />
        </div>

        <div className="flex flex-1 flex-col">
          {/* RoomCanvas 래핑하는 제스처 컨테이너 */}
          <div className="flex flex-1 flex-col">
            {/* RoomCanvas 래핑하는 제스처 컨테이너 */}
            <div
              ref={containerRef}
              className="relative z-0 flex-1 touch-none"
              style={{ cursor: !dragSession && scale > 1 ? 'grab' : 'default' }}
            >
              <RoomCanvas
                containerRef={containerRef}
                imageRef={imageRef}
                scale={scale}
                position={position}
                gridType={gridType}
                onGridTypeChange={setGridType}
                onAutoPlacementFail={handlePlacementBlocked}
              />
            </div>
          </div>

          <div className="flex-grow" />

          {/* 인벤토리 */}
          <div className="relative z-10">
            <InventoryPanel
              onCategoryClick={setGridType}
              onItemSelect={handleItemSelect}
            />
          </div>
        </div>
      </div>

      <SaveModal
        isOpen={isSaveModalOpen}
        onClose={closeSaveModal}
        onSave={handleSave}
      />
      <PlacementBlockedModal
        isOpen={isPlacementBlockedOpen}
        onClose={closePlacementBlockedModal}
      />
    </div>
  );
};

export default DecoPage;
