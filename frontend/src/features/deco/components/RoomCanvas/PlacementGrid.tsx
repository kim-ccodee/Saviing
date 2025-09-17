type Point = { x: number; y: number };

interface PlacementGridProps {
  gridLines: { x1: number; y1: number; x2: number; y2: number }[];
  highlight?: Point[] | null; // polygon vertices in screen space
}

/**
 * SVG overlay grid. Optionally highlights a polygon cell.
 */
const PlacementGrid = ({ gridLines, highlight }: PlacementGridProps) => (
  <svg
    className="pointer-events-none absolute z-10"
    style={{ width: '300%', height: '300%', left: '-100%', top: '-100%' }}
  >
    {gridLines.map((line, index) => (
      <line key={`line-${index}`} {...line} stroke="rgba(255, 38, 38, 0.7)" strokeWidth={1} />
    ))}
    {highlight && (
      <polygon
        points={highlight.map(p => `${p.x},${p.y}`).join(' ')}
        fill="rgba(255, 255, 0, 0.4)"
      />
    )}
  </svg>
);

export default PlacementGrid;
