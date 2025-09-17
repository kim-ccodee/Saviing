import backButton from '@/assets/game_button/backButton.png';
import storeButton from '@/assets/game_button/storeButton.png';
import Room from '@/features/game/room/Room';
import Coin from '@/features/game/shared/components/Coin';
import GameBackground from '@/features/game/shared/components/GameBackground';
import Inventory from '@/features/game/shop/components/Inventory';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import type { TabId } from '@/features/game/shop/types/item';
import { PAGE_PATH } from '@/shared/constants/path';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGestures } from '@/features/game/room/hooks/useGestures';

const DecoPage = () => {
  const navigate = useNavigate();

  // Grid 표시 타입 (Inventory에서 변경)
  const [gridType, setGridType] = useState<TabId | null>(null);

  // Gestures (zoom/pan) managed at page level
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const { scale, position } = useGestures({ containerRef, targetRef: imageRef });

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

        <div className="flex flex-1 flex-col">
          {/* Gesture container wraps Room */}
          <div
            ref={containerRef}
            className="relative touch-none"
            style={{ cursor: scale > 1 ? 'grab' : 'default' }}
          >
            <Room
              containerRef={containerRef}
              imageRef={imageRef}
              scale={scale}
              position={position}
              gridType={gridType}
            />
          </div>

          <div className="flex-grow" />

          {/* Inventory: clicking category sets grid type */}
          <div className="relative z-10">
            <Inventory items={mockInventoryItems} onCategoryClick={setGridType} mode="deco" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DecoPage;

