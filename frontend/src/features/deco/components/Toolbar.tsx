import { useDecoStore } from '@/features/deco/state/deco.store';
import type { DecoMode } from '@/features/deco/types/deco.types';

interface ToolbarProps {
  onSaveClick: () => void;
}

const Toolbar = ({ onSaveClick }: ToolbarProps) => {
  const mode = useDecoStore((s) => s.mode);
  const setMode = useDecoStore((s) => s.setMode);

  const modes: DecoMode[] = ['idle', 'move', 'delete'];

  return (
    <div className="flex justify-between p-2">
      <div className="flex gap-2">
        {modes.map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-transparent active:scale-95 active:brightness-90 ${mode === m ? 'bg-secondary' : 'bg-primary text-white'}`}
          >
            {m}
          </button>
        ))}
      </div>
      <button
        onClick={onSaveClick}
        className="rounded bg-primary px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90"
      >
        Save
      </button>
    </div>
  );
};

export default Toolbar;
