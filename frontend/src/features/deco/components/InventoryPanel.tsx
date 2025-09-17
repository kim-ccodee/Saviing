import Inventory from '@/features/game/shop/components/Inventory';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import type { TabId } from '@/features/game/shop/types/item';

interface InventoryPanelProps {
  onCategoryClick?: (tabId: TabId) => void;
}

/**
 * Thin wrapper around the existing Inventory to run in deco mode.
 */
const InventoryPanel = ({ onCategoryClick }: InventoryPanelProps) => {
  return (
    <Inventory items={mockInventoryItems} onCategoryClick={onCategoryClick} mode="deco" />
  );
};

export default InventoryPanel;

