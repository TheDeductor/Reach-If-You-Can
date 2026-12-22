import { ENDINGS } from '../game/endings';
import { formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';

export function Ending() {
  const state = useGameStore((s) => s.state);
  const report = useGameStore((s) => s.endingReport);
  const reportOffline = useGameStore((s) => s.endingReportOffline);
  const reportBusy = useGameStore((s) => s.reportBusy);
  const resetGame = useGameStore((s) => s.resetGame);

  const info = ENDINGS[state.endingId ?? 'gate_band'];
  const stampColor =
    info.tone === 'bad'
      ? 'border-brick text-brick'
      : info.tone === 'warm'
        ? 'border-auto-yellow text-ink'
        : 'border-auto-green text-auto-green';

  return (
    <main className="min-h-screen bg-cream text-ink flex items-center justify-center p-5">
      <article className="w-full max-w-4xl rounded-2xl border-2 border-ink bg-white p-7 shadow-[6px_6px_0_#222831]">
        <header className="flex items-start justify-between gap-4 border-b-2 border-dashed border-ink/30 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-ink/60">
              Reach If You Can · Exam Entry Slip
            </p>
            <h1 className="mt-1 text-4xl font-extrabold">{info.title}</h1>
            <p className="mt-1 text-sm text-ink/80">{info.subtitle}</p>
          </div>
          <div
            className={`shrink-0 rounded-lg border-4 ${stampColor} px-4 py-2 text-lg font-extrabold tracking-widest uppercase rotate-[-4deg]`}
          >
            {info.stamp}
          </div>
        </header>

        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <span className="rounded-lg border border-ink/30 bg-cream px-3 py-1.5">
            Arrived: {formatTime(state.minutes)}
          </span>
          <span className="rounded-lg border border-ink/30 bg-cream px-3 py-1.5">
            Money left: ₹{state.money}
          </span>
          <span className="rounded-lg border border-ink/30 bg-cream px-3 py-1.5">
            Energy: {state.energy}/100
          </span>
          <span className="rounded-lg border border-ink/30 bg-cream px-3 py-1.5">
            Battery: {state.battery}%
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-5">
          <section className="rounded-xl border border-ink/30 bg-cream/60 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {report?.headline ?? 'Your Morning Report'}
              </h2>
              {reportBusy ? (
                <span className="text-[11px] font-semibold text-auto-green animate-pulse">
                  writing recap...
                </span>
              ) : (
                reportOffline && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/60">
                    <span className="h-2 w-2 rounded-full bg-brick/70" />
                    offline line
                  </span>
                )
              )}
            </div>
            <p className="mt-2 text-sm text-ink/90 leading-relaxed">
              {report?.story ?? info.subtitle}
            </p>
            {report?.tip && (
              <p className="mt-3 rounded-lg border border-ink/20 bg-white px-3 py-2 text-xs font-medium text-ink/80">
                {report.tip}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-ink/30 bg-cream/60 p-4 max-h-56 overflow-y-auto">
            <h2 className="text-lg font-bold mb-2">Timeline of Decisions</h2>
            <ol className="space-y-1.5 text-xs">
              {state.log.map((entry, idx) => (
                <li key={`${entry.time}-${idx}`} className="flex gap-2">
                  <span className="shrink-0 font-mono font-semibold text-brick">{entry.time}</span>
                  <span className="text-ink/85">{entry.text}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <footer className="mt-6 flex items-center justify-between border-t border-ink/15 pt-4">
          <p className="text-xs text-ink/60">
            Memory tags: {state.memory.length > 0 ? state.memory.join(', ') : 'none'}
          </p>
          <button
            type="button"
            onClick={resetGame}
            className="rounded-xl border-2 border-ink bg-auto-green px-6 py-2.5 text-base font-bold text-cream shadow-[3px_3px_0_#222831] hover:translate-x-[1px] hover:translate-y-[1px] cursor-pointer"
          >
            Play again
          </button>
        </footer>
      </article>
    </main>
  );
}

