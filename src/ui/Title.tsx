import { formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';

export function Title() {
  const state = useGameStore((s) => s.state);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);

  const hasSavedRun = state.phase !== 'title' && state.phase !== 'ending';

  return (
    <main className="min-h-screen bg-cream text-ink flex items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-2xl border-2 border-ink bg-white/95 p-8 shadow-[6px_6px_0_#222831] text-center">
        <p className="inline-block rounded-full border border-ink bg-auto-yellow px-3 py-1 text-xs font-semibold uppercase tracking-widest">
          8:10 AM · Exam Gate Closes 9:30 AM
        </p>
        <h1 className="mt-4 text-5xl font-extrabold leading-tight tracking-tight text-ink">
          Reach If You Can
        </h1>
        <p className="mt-1 text-lg font-semibold text-brick italic">
          You may never reach
        </p>
        <p className="mt-4 text-base text-ink/80 leading-relaxed">
          You overslept. Exam at 9:30. ₹150, a dying phone, and a city that does not care.
          Talk, bargain and choose your way there.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-ink/80">
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">₹150 Cash</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">80 Min Left</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">Energy 80</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">Battery 30%</span>
        </div>

        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={hasSavedRun ? resetGame : startGame}
            className="w-full max-w-xs rounded-xl border-2 border-ink bg-auto-green px-8 py-3 text-lg font-bold text-cream shadow-[4px_4px_0_#222831] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#222831] cursor-pointer"
          >
            {hasSavedRun ? 'Start New Run' : 'Start'}
          </button>
          {hasSavedRun && (
            <p className="text-xs text-ink/60">
              Saved run at {formatTime(state.minutes)} ({state.phase})
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
