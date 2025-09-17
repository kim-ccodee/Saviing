import { useDecoStore } from '@/features/deco/state/deco.store';
import type { DecoMode } from '@/features/deco/types/deco.types';

/**
 * Minimal toolbar to toggle modes (MVP).
 */
const Toolbar = () => {
  const mode = useDecoStore((s) => s.mode);
  const setMode = useDecoStore((s) => s.setMode);

  const modes: DecoMode[] = ['idle', 'move', 'delete'];

  return (
    <div className="flex gap-2 p-2">
      {modes.map(m => (
        <button
          key={m}
          onClick={() => setMode(m)}
          className={`rounded px-3 py-1 text-sm ${mode === m ? 'bg-primary text-white' : 'bg-secondary'}`}
        >
          {m}
        </button>
      ))}
    </div>
  );
};

export default Toolbar;
