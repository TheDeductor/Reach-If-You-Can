import { Phase } from '../game/state';
import { useGameStore } from '../store/gameStore';

interface Stop {
  id: string;
  label: string;
  phases: readonly Phase[];
}

const STOPS: readonly Stop[] = [
  { id: 'home', label: 'Home (8:10 AM)', phases: ['pack', 'transport'] },
  { id: 'stand', label: 'Auto Stand / Road', phases: ['bargain'] },
  { id: 'event', label: 'Mid-way Crossing', phases: ['event'] },
  { id: 'chai', label: 'Sharma ji Chai Tapri', phases: ['chai'] },
  { id: 'kaka', label: 'Hospital Turn (Kaka)', phases: ['kaka'] },
  { id: 'lastLeg', label: 'Last Stretch', phases: ['lastLeg'] },
  { id: 'gate', label: 'College Gate (9:30)', phases: ['gate', 'ending'] },
];

export function Map() {
  const state = useGameStore((s) => s.state);
  const knowsShortcut = state.memory.includes('asked_sharma');
  const activeIdx = Math.max(
    0,
    STOPS.findIndex((st) => st.phases.includes(state.phase)),
  );

  return (
    <aside className="rounded-xl border-2 border-ink bg-white/90 p-3.5 shadow-[3px_3px_0_#222831] flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">Route Map</h2>
          <span className="text-[11px] font-semibold text-brick">
            {state.transport ? state.transport.toUpperCase() : 'HOME'}
          </span>
        </div>

        <ol className="relative space-y-2.5 pl-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-ink/25">
          {STOPS.map((stop, idx) => {
            const done = idx < activeIdx;
            const current = idx === activeIdx;
            return (
              <li key={stop.id} className="relative flex items-center gap-2 text-xs">
                <span
                  className={`absolute -left-5 h-4 w-4 rounded-full border-2 border-ink flex items-center justify-center text-[9px] font-bold ${
                    current
                      ? 'bg-auto-yellow scale-110'
                      : done
                        ? 'bg-auto-green text-cream'
                        : 'bg-cream'
                  }`}
                >
                  {done ? '✓' : current ? '•' : ''}
                </span>
                <span
                  className={
                    current
                      ? 'font-bold text-ink'
                      : done
                        ? 'text-ink/55 line-through'
                        : 'text-ink/70'
                  }
                >
                  {stop.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-3 rounded-lg border border-dashed border-ink/30 bg-cream/70 p-2 text-[11px] text-ink/75 space-y-1">
        <p>
          <strong>Shortcut:</strong>{' '}
          {knowsShortcut
            ? state.eventId === 'sudden_rain'
              ? 'Known (muddy: 8 min)'
              : 'Known (fast: 5 min)'
            : 'Locked (ask Sharma ji)'}
        </p>
        {state.eventId === 'sudden_rain' && (
          <p className="font-semibold text-brick">Weather: Rainy</p>
        )}
      </div>
    </aside>
  );
}
