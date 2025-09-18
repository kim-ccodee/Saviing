import backButton from '@/assets/game_button/backButton.png';
import storeButton from '@/assets/game_button/storeButton.png';
import Coin from '@/features/game/shared/components/Coin';
import GameBackground from '@/features/game/shared/components/GameBackground';
import { PAGE_PATH } from '@/shared/constants/path';
import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { useGestures } from '@/features/game/room/hooks/useGestures';
import { useDecoStore } from '@/features/deco/state/deco.store';
import type { TabId } from '@/features/game/shop/types/item';
import RoomCanvas from '@/features/deco/components/RoomCanvas/RoomCanvas';
import InventoryPanel from '@/features/deco/components/InventoryPanel';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';

/**
 * Deco page (MVP)
 * - Top: Room canvas with zoom/pan gestures and grid overlay
 * - Bottom: Inventory panel for choosing grid type and items
 */
const DecoPage = () => {
  const navigate = useNavigate();
  const [gridType, setGridType] = useState<TabId | null>(null);

  // gestures at page-level
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const mode = useDecoStore((s) => s.mode);
  const panEnabled = mode === 'idle';
  const { scale, position } = useGestures({
    containerRef,
    targetRef: imageRef,
    panEnabled,
    zoomEnabled: panEnabled,
  });

  // Sync scale to global deco store so items can size accordingly
  const setScale = useDecoStore((s) => s.setScale);
  useEffect(() => {
    setScale(scale);
  }, [scale, setScale]);

  // When category (gridType) changes, clear any active ghost/move selection
  const resetMode = useDecoStore((s) => s.setMode);
  const resetSelected = useDecoStore((s) => s.setSelectedItemId);
  const resetMovingId = useDecoStore((s) => s.setMovingPlacedId);
  useEffect(() => {
    resetSelected(null);
    resetMovingId(null);
    resetMode('idle');
  }, [gridType, resetMode, resetSelected, resetMovingId]);

  return (
    <div className="game relative flex h-screen flex-col overflow-hidden font-galmuri">
      <GameBackground />

      <div className="relative z-10 flex h-full flex-col">
        {/* Header */}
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

        {/* 모드 버튼 제거됨 */}

        <div className="flex flex-1 flex-col">
          {/* Gesture container wraps RoomCanvas */}
          <div
            ref={containerRef}
            className="relative z-40 touch-none overflow-hidden"
            style={{ cursor: panEnabled && scale > 1 ? 'grab' : 'default' }}
          >
            <RoomCanvas
              containerRef={containerRef}
              imageRef={imageRef}
              scale={scale}
              position={position}
              gridType={gridType}
            />
          </div>

          <div className="flex-grow" />

          {/* Inventory */}
          <div className="relative z-10">
            <InventoryPanel onCategoryClick={setGridType} />
          </div>
        </div>

        {/* 배치 중 상호작용 차단 오버레이 + 안내 */}
        {mode === 'move' && (
          <OverlayBlocker />
        )}
      </div>

      {/* 전역 다이얼로그 */}
      <GlobalDialog />
    </div>
  );
};

export default DecoPage;

// 내부 전역 다이얼로그 컴포넌트
function GlobalDialog() {
  const open = useDecoStore(s => s.dialog.open);
  const message = useDecoStore(s => s.dialog.message);
  const hideDialog = useDecoStore(s => s.hideDialog);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) hideDialog(); }}>
      <DialogContent showCloseButton>
        <DialogHeader>
          <DialogTitle>알림</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

function OverlayBlocker() {
  const showDialog = useDecoStore(s => s.showDialog);
  return (
    <div
      className="fixed inset-0 z-30"
      onClick={() => showDialog('배치 중에는 다른 요소와 상호작용할 수 없습니다.')}
      aria-hidden="true"
    />
  );
}
