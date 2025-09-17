import Inventory from '@/features/game/shop/components/Inventory';
import { mockInventoryItems } from '@/features/game/shop/mocks/inventoryMockData';
import type { Item, TabId } from '@/features/game/shop/types/item';

interface InventoryPanelProps {
  onCategoryClick?: (tabId: TabId) => void;
  onItemSelect?: (item: Item) => void;
}

/**
 * Thin wrapper around the existing Inventory to run in deco mode.
 */
const InventoryPanel = ({
  onCategoryClick,
  onItemSelect,
}: InventoryPanelProps) => {
  return (
    <Inventory
      items={mockInventoryItems}
      onCategoryClick={onCategoryClick}
      onItemSelect={onItemSelect}
      mode="deco"
    />
  );
};

export default InventoryPanel;
