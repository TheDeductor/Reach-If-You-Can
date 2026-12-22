import { GATE_CLOSE_MINUTES, formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';

export function Resources() {
  const state = useGameStore((s) => s.state);
  const useItem = useGameStore((s) => s.useItem);
  const setPhoneOpen = useGameStore((s) => s.setPhoneOpen);
  const actionLock = useGameStore((s) => s.actionLock);

  const minutesLeft = GATE_CLOSE_MINUTES - state.minutes;
  const isLate = minutesLeft < 0;
  const isTired = state.energy < 25;
  const canUseItem = state.item !== null && state.item !== 'cash' && !state.itemUsed;

  return (
    <aside className="rounded-xl border-2 border-ink bg-white/90 p-3.5 shadow-[3px_3px_0_#222831] flex flex-col justify-between h-full">
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">Status</h2>

        <div className="rounded-lg border border-ink/30 bg-cream px-3 py-2">
          <p className="text-[10px] font-bold uppercase text-ink/60">Clock</p>
          <p className="text-xl font-extrabold leading-tight">{formatTime(state.minutes)}</p>
          <p className={`text-[11px] font-semibold ${isLate ? 'text-brick' : 'text-auto-green'}`}>
            {isLate
              ? `${Math.abs(minutesLeft)} min past 9:30`
              : `${minutesLeft} min to gate close`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-ink/30 bg-cream px-2.5 py-2">
            <p className="text-[10px] font-bold uppercase text-ink/60">Money</p>
            <p className="text-lg font-extrabold">₹{state.money}</p>
          </div>
          <div className="rounded-lg border border-ink/30 bg-cream px-2.5 py-2">
            <p className="text-[10px] font-bold uppercase text-ink/60">Battery</p>
            <p className={`text-lg font-extrabold ${state.battery <= 10 ? 'text-brick' : ''}`}>
              {state.battery}%
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-ink/30 bg-cream px-3 py-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase text-ink/60">Energy</p>
            <span className="text-xs font-bold">{state.energy}/100</span>
          </div>
          <div className="mt-1 h-2.5 w-full rounded-full border border-ink/40 bg-white overflow-hidden">
            <div
              className={`h-full transition-all ${
                isTired ? 'bg-brick' : state.energy < 50 ? 'bg-auto-yellow' : 'bg-auto-green'
              }`}
              style={{ width: `${state.energy}%` }}
            />
          </div>
          {isTired && (
            <p className="mt-1 text-[11px] font-bold text-brick">
              Thak gaye! Walking takes 1.5x time.
            </p>
          )}
        </div>

        {canUseItem && (
          <button
            type="button"
            disabled={actionLock}
            onClick={useItem}
            className="w-full rounded-lg border-2 border-ink bg-auto-yellow px-3 py-2 text-xs font-bold text-ink shadow-[2px_2px_0_#222831] cursor-pointer"
          >
            {state.item === 'powerbank' ? 'Use Power Bank (+40%)' : 'Eat Tiffin (+25 Energy)'}
          </button>
        )}

        <button
          type="button"
          onClick={() => setPhoneOpen(true)}
          className="w-full rounded-lg border-2 border-ink bg-ink px-3 py-2 text-xs font-bold text-cream hover:bg-auto-green transition cursor-pointer"
        >
          {state.battery === 0 ? 'Phone Dead (0%)' : 'Open Phone (Saathi / Rohan)'}
        </button>
      </div>

      {state.memory.length > 0 && (
        <div className="mt-3 border-t border-ink/15 pt-2">
          <p className="text-[10px] font-bold uppercase text-ink/50 mb-1">Memory</p>
          <div className="flex flex-wrap gap-1">
            {state.memory.map((tag) => (
              <span
                key={tag}
                className="rounded border border-ink/20 bg-cream px-1.5 py-0.5 text-[10px] font-medium text-ink/75"
              >
                {tag.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
