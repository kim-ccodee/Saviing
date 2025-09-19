interface Point {
  x: number;
  y: number;
}

interface HighlightCell {
  polygon: Point[];
}

interface PlacementGridProps {
  surfaces?: (Point[] | null | undefined)[];
  highlight?: HighlightCell[] | null;
  highlightState?: 'valid' | 'invalid';
}

/**
 * 표면을 검은색 평면으로 렌더하고, 필요 시 하이라이트를 표시한다.
 */
const PlacementGrid = ({ surfaces, highlight, highlightState = 'valid' }: PlacementGridProps) => (
  <svg
    className="pointer-events-none absolute z-10"
    style={{ width: '300%', height: '300%', left: '-100%', top: '-100%' }}
  >
    {surfaces
      ?.filter((surface): surface is Point[] => Array.isArray(surface) && surface.length === 4)
      .map((surface, index) => (
        <polygon
          key={`surface-${index}`}
          points={surface.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="rgba(107, 107, 107, 0.6)"
          fillOpacity={0.8}
        />
      ))}
    {highlight?.map((cell, index) => (
      <polygon
        key={`highlight-${index}`}
        points={cell.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
        fill={highlightState === 'valid' ? 'rgba(0, 255, 21, 0.4)' : 'rgba(255, 0, 0, 0.4)'}
      />
    ))}
  </svg>
);

export default PlacementGrid;
