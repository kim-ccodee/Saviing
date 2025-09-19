import { memo } from 'react';
import type { DragSession } from '@/features/deco/types/deco.types';

interface DragPreviewProps {
  dragSession: DragSession | null;
  ghostCellId: string | null;
  footprintCellIds: string[];
  cellLookup: Map<string, { center: { x: number; y: number } }>;
  itemImageById: Map<string, string>;
  scale: number;
  resolveOffsets: (itemId: string, fallback?: { offsetX?: number; offsetY?: number }) => {
    offsetX: number;
    offsetY: number;
  };
  onCommit: () => boolean;
  onCancel?: () => void;
  onDelete?: () => void;
  isValidPlacement: boolean;
}

const DragPreviewComponent = ({
  dragSession,
  ghostCellId,
  footprintCellIds,
  cellLookup,
  itemImageById,
  scale,
  resolveOffsets,
  onCommit,
  onCancel,
  onDelete,
  isValidPlacement,
}: DragPreviewProps) => {
  if (!dragSession || !ghostCellId) {
    return null;
  }

  const footprintCenters = footprintCellIds
    .map((id) => cellLookup.get(id)?.center)
    .filter((center): center is { x: number; y: number } => Boolean(center));
  const anchorCenter = cellLookup.get(ghostCellId)?.center ?? null;
  const targetCenter = footprintCenters.length
    ? {
        x: footprintCenters.reduce((sum, cell) => sum + cell.x, 0) / footprintCenters.length,
        y: footprintCenters.reduce((sum, cell) => sum + cell.y, 0) / footprintCenters.length,
      }
    : anchorCenter;
  const src = itemImageById.get(dragSession.itemId);

  if (!targetCenter || !src) {
    return null;
  }

  const { offsetX, offsetY } = resolveOffsets(dragSession.itemId, {
    offsetX: dragSession.offsetX,
    offsetY: dragSession.offsetY,
  });
  const adjustedCenter = {
    x: targetCenter.x + offsetX * scale,
    y: targetCenter.y + offsetY * scale,
  };
  const previewOpacity = isValidPlacement ? 0.6 : 0.3;

  const handleCommit = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (!isValidPlacement) {
      return;
    }
    onCommit();
  };

  const handleCancel = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    onCancel?.();
  };

  const handleDelete = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    onDelete?.();
  };

  return (
    <div
      className="absolute z-30"
      style={{ left: adjustedCenter.x, top: adjustedCenter.y, transform: 'translate(-50%, -50%)' }}
      data-deco-interactive="true"
    >
      <div className="relative inline-block">
        <img
          src={src}
          alt={dragSession.itemId}
          className="block pointer-events-none select-none"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            opacity: previewOpacity,
          }}
          draggable={false}
        />
        <div
          className="absolute left-1/2 top-full mt-2 flex -translate-x-1/2 gap-2"
          data-deco-control="true"
        >
          <button
            type="button"
            onClick={handleCommit}
            className={`rounded px-2 py-[2px] text-xs text-white shadow focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 whitespace-nowrap ${isValidPlacement ? 'bg-primary active:brightness-90' : 'bg-gray-400 opacity-70 cursor-not-allowed'}`}
            disabled={!isValidPlacement}
          >
            배치
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="rounded bg-white px-2 py-[2px] text-xs text-primary shadow focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90 whitespace-nowrap"
          >
            취소
          </button>
          {dragSession.originalItem && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded bg-secondary px-2 py-[2px] text-xs text-white shadow focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90 whitespace-nowrap"
            >
              삭제
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

DragPreviewComponent.displayName = 'DragPreview';

const DragPreview = memo(DragPreviewComponent);

export default DragPreview;
