import { memo } from 'react';
import type { DragSession } from '@/features/deco/types/deco.types';

interface DragPreviewProps {
  dragSession: DragSession | null;
  ghostCellId: string | null;
  cellLookup: Map<string, { center: { x: number; y: number } }>;
  itemImageById: Map<string, string>;
  scale: number;
  onCommit: () => boolean;
  onCancel?: () => void;
  onDelete?: () => void;
}

const DragPreviewComponent = ({
  dragSession,
  ghostCellId,
  cellLookup,
  itemImageById,
  scale,
  onCommit,
  onCancel,
  onDelete,
}: DragPreviewProps) => {
  if (!dragSession || !ghostCellId) return null;

  const cell = cellLookup.get(ghostCellId);
  const src = itemImageById.get(dragSession.itemId);

  if (!cell || !src) return null;

  const handleCommit = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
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
      style={{ left: cell.center.x, top: cell.center.y, transform: 'translate(-50%, -50%)' }}
      data-deco-interactive="true"
    >
      <div className="relative inline-block">
        <img
          src={src}
          alt={dragSession.itemId}
          className="block pointer-events-none select-none"
          style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
          draggable={false}
        />
        <div
          className="absolute left-1/2 top-full mt-2 flex -translate-x-1/2 gap-2"
          data-deco-control="true"
        >
          <button
            type="button"
            onClick={handleCommit}
            className="rounded bg-primary px-2 py-[2px] text-xs text-white shadow focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90 whitespace-nowrap"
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
