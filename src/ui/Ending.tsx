import { useEffect } from 'react';
import { playSfx } from '../audio/sfx';
import { speakNpcLine, stopSpeaking } from '../audio/tts';
import { ENDINGS } from '../game/endings';
import { formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';
import { AudioControls } from './AudioToggle';

export function Ending() {
  const state = useGameStore((s) => s.state);
  const report = useGameStore((s) => s.endingReport);
  const reportOffline = useGameStore((s) => s.endingReportOffline);
  const reportBusy = useGameStore((s) => s.reportBusy);
  const resetGame = useGameStore((s) => s.resetGame);

  const info = ENDINGS[state.endingId ?? 'gate_band'];

  useEffect(() => {
    playSfx('stamp_slam');
    const timer = window.setTimeout(() => {
      if (info.tone === 'bad') playSfx('ending_bad');
      else if (info.tone === 'warm') playSfx('ending_warm');
      else playSfx('ending_good');
    }, 240);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [info.tone, state.endingId]);

  const stampColor =
    info.tone === 'bad'
      ? 'border-brick text-brick'
      : info.tone === 'warm'
        ? 'border-auto-yellow text-ink bg-auto-yellow/20'
        : 'border-auto-green text-auto-green';

  return (
    <main className="min-h-screen bg-cream text-ink flex items-center justify-center p-5">
      <article className="slip-paper w-full max-w-4xl rounded-xl border-2 border-ink bg-white shadow-[8px_8px_0_#222831] overflow-hidden">
        {/* Top perforated exam slip header bar */}
        <div className="bg-ink text-cream px-6 py-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest border-b-2 border-dashed border-auto-yellow">
          <span>Reach If You Can · Exam Entry Slip</span>
          <span>Roll No. #{String(state.seed).slice(-4).padStart(4, '0')} · Gate Cutoff 9:30 AM</span>
        </div>

        <div className="p-6">
          <header className="relative flex items-start justify-between gap-4 border-b-2 border-dashed border-ink/35 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brick">
                Official Morning Outcome
              </p>
              <h1 className="mt-0.5 text-4xl font-extrabold leading-tight">{info.title}</h1>
              <p className="mt-1 text-sm text-ink/80">{info.subtitle}</p>
            </div>
            <div
              className={`exam-stamp shrink-0 rounded-md border-4 ${stampColor} px-5 py-2.5 text-xl font-extrabold tracking-widest uppercase select-none`}
            >
              {info.stamp}
            </div>
          </header>

          {/* Ruled slip field grid */}
          <div className="mt-4 grid grid-cols-4 border-2 border-ink rounded-lg overflow-hidden text-center">
            <div className="border-r-2 border-ink bg-cream/60 py-2 px-2">
              <p className="text-[10px] font-bold uppercase text-ink/60">Arrived</p>
              <p className="text-base font-extrabold">{formatTime(state.minutes)}</p>
            </div>
            <div className="border-r-2 border-ink bg-cream/60 py-2 px-2">
              <p className="text-[10px] font-bold uppercase text-ink/60">Cash Left</p>
              <p className="text-base font-extrabold">₹{state.money}</p>
            </div>
            <div className="border-r-2 border-ink bg-cream/60 py-2 px-2">
              <p className="text-[10px] font-bold uppercase text-ink/60">Energy</p>
              <p className="text-base font-extrabold">{state.energy}/100</p>
            </div>
            <div className="bg-cream/60 py-2 px-2">
              <p className="text-[10px] font-bold uppercase text-ink/60">Battery</p>
              <p className="text-base font-extrabold">{state.battery}%</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-5">
            <section className="rounded-lg border-2 border-ink/70 bg-cream/55 p-4">
              <div className="flex items-center justify-between border-b border-dashed border-ink/25 pb-1.5">
                <h2 className="text-lg font-extrabold">
                  {report?.headline ?? 'Your Morning Report'}
                </h2>
                {reportBusy ? (
                  <span className="text-[11px] font-semibold text-auto-green animate-pulse">
                    writing recap...
                  </span>
                ) : (
                  reportOffline && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink/60">
                      <span className="h-2 w-2 rounded-full bg-brick/75" />
                      offline line
                    </span>
                  )
                )}
              </div>
              <p className="mt-2.5 text-sm text-ink/90 leading-relaxed">
                {report?.story ?? info.subtitle}
              </p>
              {report?.tip && (
                <p className="mt-3 rounded-md border border-ink/25 bg-white px-3 py-2 text-xs font-semibold text-ink/80">
                  {report.tip}
                </p>
              )}
            </section>

            <section className="rounded-lg border-2 border-ink/70 bg-cream/55 p-4">
              <h2 className="text-lg font-extrabold border-b border-dashed border-ink/25 pb-1.5 mb-2">
                Decision Timeline
              </h2>
              <ol className="space-y-1.5 text-xs">
                {state.log.map((entry, idx) => (
                  <li key={`${entry.time}-${idx}`} className="flex gap-2">
                    <span className="shrink-0 font-mono font-bold text-brick">{entry.time}</span>
                    <span className="text-ink/85">{entry.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <footer className="mt-5 flex items-center justify-between border-t-2 border-dashed border-ink/30 pt-4">
            <div className="text-xs text-ink/65">
              <span className="font-bold uppercase tracking-wider">Invigilator Note:</span>{' '}
              {state.memory.length > 0 ? state.memory.map((t) => t.replace(/_/g, ' ')).join(' · ') : 'No special tags'}
              {state.forcedRestOccurred && (
                <span className="ml-2 font-bold text-brick">· Forced rest taken</span>
              )}
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  speakNpcLine(
                    'narrator',
                    `${info.title}. ${report?.headline ?? ''}. ${report?.story ?? info.subtitle}`,
                    { force: true, clipHint: `ending_${state.endingId ?? 'gate_band'}` },
                  )
                }
                className="rounded-lg border-2 border-ink bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-[2px_2px_0_#222831] hover:bg-auto-yellow/35 cursor-pointer"
              >
                🔊 Read recap
              </button>
              <AudioControls />
              <button
                type="button"
                onClick={resetGame}
                className="rounded-xl border-2 border-ink bg-auto-green px-6 py-2.5 text-base font-bold text-cream shadow-[3px_3px_0_#222831] hover:translate-x-[1px] hover:translate-y-[1px] cursor-pointer"
              >
                Play again
              </button>
            </div>
          </footer>
        </div>
      </article>
    </main>
  );
}
