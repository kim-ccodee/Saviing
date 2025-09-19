interface GhostItemProps {
  visible: boolean;
  color?: string; // preview color
}

/**
 * Ghost/preview of the item to be placed. Not wired yet (MVP placeholder).
 */
const GhostItem = ({ visible, color = 'rgba(0,255,0,0.3)' }: GhostItemProps) => {
  if (!visible) {
    return null;
  }
  return <div className="absolute" style={{ background: color }} />;
};

export default GhostItem;

