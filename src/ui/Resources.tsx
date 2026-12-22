import { GATE_CLOSE_MINUTES, formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';

function deltaClass(delta: number | undefined): string {
  if (!delta) return '';
  return delta > 0 ? 'flash-gain' : 'flash-loss';
}

export function Resources() {
  const state = useGameStore((s) => s.state);
  const lastDelta = useGameStore((s) => s.lastDelta);
  const useItem = useGameStore((s) => s.useItem);
  const setPhoneOpen = useGameStore((s) => s.setPhoneOpen);
  const actionLock = useGameStore((s) => s.actionLock);

  const minutesLeft = GATE_CLOSE_MINUTES - state.minutes;
  const isLate = minutesLeft < 0;
  const isTired = state.energy < 25;
  const canUseItem = state.item !== null && state.item !== 'cash' && !state.itemUsed;

  const formattedClock = formatTime(state.minutes);
  const [clockMain, clockSuffix] = formattedClock.split(' ');
  const [clockHr, clockMin] = (clockMain ?? '8:10').split(':');

  const seq = lastDelta?.seq ?? 0;

  return (
    <aside className="rounded-xl border-2 border-ink bg-white/95 p-3.5 shadow-[3px_3px_0_#222831] flex flex-col justify-between h-full">
      <div className="space-y-2.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">Status</h2>

        <div
          key={`clock-${seq}`}
          className={`rounded-lg border-2 border-ink bg-cream px-3 py-2 ${
            lastDelta?.minutes ? 'flash-loss' : ''
          }`}
        >
          <p className="text-[10px] font-bold uppercase text-ink/60">Clock · Gate 9:30 AM</p>
          <p className="text-2xl font-extrabold leading-tight tabular-nums">
            {clockHr}
            <span className="clock-tick">:</span>
            {clockMin} <span className="text-base">{clockSuffix}</span>
          </p>
          <p className={`text-[11px] font-bold ${isLate ? 'text-brick' : 'text-auto-green'}`}>
            {isLate
              ? `${Math.abs(minutesLeft)} min past 9:30!`
              : `${minutesLeft} min left`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div
            key={`money-${seq}`}
            className={`rounded-lg border-2 border-ink/80 bg-cream px-2.5 py-2 ${deltaClass(
              lastDelta?.money,
            )}`}
          >
            <p className="text-[10px] font-bold uppercase text-ink/60">Money</p>
            <p className={`text-lg font-extrabold tabular-nums ${state.money < 30 ? 'text-brick' : ''}`}>
              ₹{state.money}
            </p>
          </div>
          <div
            key={`bat-${seq}`}
            className={`rounded-lg border-2 border-ink/80 bg-cream px-2.5 py-2 ${deltaClass(
              lastDelta?.battery,
            )}`}
          >
            <p className="text-[10px] font-bold uppercase text-ink/60">Battery</p>
            <p className={`text-lg font-extrabold tabular-nums ${state.battery <= 10 ? 'text-brick' : ''}`}>
              {state.battery}%
            </p>
          </div>
        </div>

        <div
          key={`energy-${seq}`}
          className={`rounded-lg border-2 border-ink/80 bg-cream px-3 py-2 ${deltaClass(
            lastDelta?.energy,
          )}`}
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase text-ink/60">Energy</p>
            <span className="text-xs font-extrabold tabular-nums">{state.energy}/100</span>
          </div>
          <div className="mt-1 h-2.5 w-full rounded-full border border-ink/50 bg-white overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isTired ? 'bg-brick' : state.energy < 50 ? 'bg-auto-yellow' : 'bg-auto-green'
              }`}
              style={{ width: `${state.energy}%` }}
            />
          </div>
          {isTired && (
            <p className="mt-1 text-[11px] font-bold text-brick">
              Thak gaye! Walking ×1.5 slower.
            </p>
          )}
        </div>

        {canUseItem && (
          <button
            type="button"
            disabled={actionLock}
            onClick={useItem}
            className="w-full rounded-lg border-2 border-ink bg-auto-yellow px-3 py-2 text-xs font-bold text-ink shadow-[2px_2px_0_#222831] hover:translate-y-[-1px] transition cursor-pointer"
          >
            {state.item === 'powerbank' ? 'Use Power Bank (+40%)' : 'Eat Tiffin (+25 Energy)'}
          </button>
        )}

        <button
          type="button"
          onClick={() => setPhoneOpen(true)}
          className={`w-full rounded-lg border-2 border-ink px-3 py-2 text-xs font-bold text-cream transition cursor-pointer ${
            state.battery === 0 ? 'bg-ink/70' : 'bg-ink hover:bg-auto-green'
          }`}
        >
          {state.battery === 0 ? 'Phone Dead (0%)' : 'Open Phone (Saathi / Rohan)'}
        </button>
      </div>

      {state.memory.length > 0 && (
        <div className="mt-2 border-t border-ink/15 pt-2">
          <p className="text-[10px] font-bold uppercase text-ink/50 mb-1">Remembered</p>
          <div className="flex flex-wrap gap-1">
            {state.memory.map((tag) => (
              <span
                key={tag}
                className="rounded border border-ink/25 bg-auto-yellow/25 px-1.5 py-0.5 text-[10px] font-semibold text-ink/85"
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
