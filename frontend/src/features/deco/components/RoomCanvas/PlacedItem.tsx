import type { PlacedItem } from '@/features/deco/types/deco.types';

interface PlacedItemProps {
  item: PlacedItem;
}

/**
 * Stub for placed item rendering. MVP intentionally minimal.
 */
const PlacedItem = ({ item }: PlacedItemProps) => {
  return (
    <div className="pointer-events-auto absolute" data-id={item.id} />
  );
};

export default PlacedItem;

