import { useEffect, useRef } from 'react';
import { ROHAN_CALL_BATTERY_COST, SAATHI_BATTERY_COST } from '../game/engine';
import { formatTime } from '../game/state';
import { useGameStore } from '../store/gameStore';

export function Phone() {
  const state = useGameStore((s) => s.state);
  const phoneOpen = useGameStore((s) => s.phoneOpen);
  const setPhoneOpen = useGameStore((s) => s.setPhoneOpen);
  const callRohan = useGameStore((s) => s.callRohan);
  const askSaathi = useGameStore((s) => s.askSaathi);
  const saathiAdvice = useGameStore((s) => s.saathiAdvice);
  const saathiOffline = useGameStore((s) => s.saathiOffline);
  const saathiBusy = useGameStore((s) => s.saathiBusy);
  const useItem = useGameStore((s) => s.useItem);
  const actionLock = useGameStore((s) => s.actionLock);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // Modal accessibility: Escape closes, focus moves into the dialog, and
  // focus returns to the control that opened it.
  useEffect(() => {
    if (!phoneOpen) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPhoneOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
      if (previous && previous.isConnected) previous.focus();
    };
  }, [phoneOpen, setPhoneOpen]);

  if (!phoneOpen) return null;

  const isDead = state.battery === 0;
  const canStillTakeBike = state.phase === 'transport' || state.phase === 'bargain';
  const canCallRohan =
    canStillTakeBike && !state.rohanCalled && state.battery >= ROHAN_CALL_BATTERY_COST;
  const canAskSaathi = state.battery >= SAATHI_BATTERY_COST;
  const canUsePowerbank = state.item === 'powerbank' && !state.itemUsed;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4"
      onClick={() => setPhoneOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-title"
        className="w-full max-w-sm rounded-3xl border-4 border-ink bg-white p-5 shadow-[8px_8px_0_#222831]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink/15 pb-3">
          <div>
            <p className="text-xs font-bold text-ink/60">{formatTime(state.minutes)}</p>
            <h2 id="phone-title" className="text-xl font-extrabold">Your Phone</h2>
          </div>
          <div className="text-right">
            <p className={`text-sm font-bold ${state.battery <= 10 ? 'text-brick' : 'text-auto-green'}`}>
              {state.battery}%
            </p>
            <div className="mt-1 h-2 w-16 rounded-full border border-ink/40 bg-cream overflow-hidden">
              <div
                className={`h-full transition-all ${state.battery <= 10 ? 'bg-brick' : 'bg-auto-green'}`}
                style={{ width: `${state.battery}%` }}
              />
            </div>
          </div>
        </div>

        {isDead ? (
          <div className="my-6 rounded-xl border border-ink/30 bg-ink text-cream p-5 text-center">
            <p className="text-lg font-bold">Phone switched off (0%)</p>
            <p className="mt-1 text-xs text-cream/75">
              You can still finish the run without your phone.
            </p>
          </div>
        ) : (
          <div className="my-4 space-y-3">
            <div className="rounded-xl border border-ink/25 bg-cream/60 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Saathi Route Helper</h3>
                {saathiOffline && saathiAdvice && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink/60">
                    <span className="h-1.5 w-1.5 rounded-full bg-brick/70" />
                    offline line
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-ink/75 leading-relaxed">
                {saathiAdvice ?? 'Explains time, money, and energy trade-offs without spoilers.'}
              </p>
              <button
                type="button"
                disabled={!canAskSaathi || actionLock || saathiBusy}
                onClick={askSaathi}
                className="mt-2.5 w-full rounded-lg border border-ink bg-auto-yellow px-3 py-2 text-xs font-bold text-ink disabled:opacity-50 cursor-pointer"
              >
                {saathiBusy
                  ? 'Saathi is thinking...'
                  : canAskSaathi
                    ? `Ask Saathi (-${SAATHI_BATTERY_COST}% battery)`
                    : `Need ${SAATHI_BATTERY_COST}% battery`}
              </button>
            </div>

            <div className="rounded-xl border border-ink/25 bg-cream/60 p-3">
              <h3 className="text-sm font-bold">Call Rohan (Bike)</h3>
              <p className="mt-1 text-xs text-ink/75">
                {state.rohanCalled
                  ? 'Already called! Picking Rohan’s bike will not charge battery again.'
                  : !canStillTakeBike
                    ? 'Transport already chosen — Rohan call is no longer needed.'
                    : 'Wake Rohan up early so he keeps the bike ready (₹50 fuel still applies).'}
              </p>
              <button
                type="button"
                disabled={!canCallRohan || actionLock}
                onClick={callRohan}
                className="mt-2.5 w-full rounded-lg border border-ink bg-auto-green px-3 py-2 text-xs font-bold text-cream disabled:opacity-50 cursor-pointer"
              >
                {state.rohanCalled
                  ? 'Rohan already called'
                  : !canStillTakeBike
                    ? 'Bike unavailable now'
                    : canCallRohan
                      ? `Call Rohan (-${ROHAN_CALL_BATTERY_COST}% battery)`
                      : `Need ${ROHAN_CALL_BATTERY_COST}% battery`}
              </button>
            </div>
          </div>
        )}

        {canUsePowerbank && (
          <button
            type="button"
            disabled={actionLock}
            onClick={useItem}
            className="mb-3 w-full rounded-lg border border-ink bg-auto-yellow px-3 py-2 text-xs font-bold text-ink cursor-pointer"
          >
            Plug in Power Bank (+40% battery)
          </button>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={() => setPhoneOpen(false)}
          className="w-full rounded-lg border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-white cursor-pointer"
        >
          Close Phone
        </button>
      </div>
    </div>
  );
}

