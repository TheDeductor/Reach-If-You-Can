import { FormEvent, useState } from 'react';
import {
  BARGAIN_MAX_TURNS,
} from '../game/bargain';
import {
  CHAI_COST,
  getAvailableEventOptions,
  getAvailableTransports,
  getGateStatus,
} from '../game/engine';
import { getEventById } from '../game/events';
import { useGameStore } from '../store/gameStore';
import { Dialogue } from './Dialogue';
import { Map } from './Map';
import { Resources } from './Resources';

function BargainPanel() {
  const state = useGameStore((s) => s.state);
  const bargainHint = useGameStore((s) => s.bargainHint);
  const submitBargain = useGameStore((s) => s.submitBargain);
  const acceptFinalBargain = useGameStore((s) => s.acceptFinalBargain);
  const walkAwayBargain = useGameStore((s) => s.walkAwayBargain);
  const actionLock = useGameStore((s) => s.actionLock);
  const aiBusy = useGameStore((s) => s.aiBusy);

  const [offerInput, setOfferInput] = useState('120');
  const [messageInput, setMessageInput] = useState('');

  const { bargain } = state;
  const isFinal = bargain.status === 'final';
  const finalPrice = bargain.agreedPrice ?? bargain.ask;
  const canAffordFinal = state.money >= finalPrice;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitBargain(offerInput, messageInput);
    setMessageInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-ink/15 pb-2">
        <div>
          <h2 className="text-2xl font-extrabold">Bargain with Raju</h2>
          <p className="text-xs text-ink/70">
            Turn {bargain.turn}/{BARGAIN_MAX_TURNS} · Current ask: <strong>₹{bargain.ask}</strong>
          </p>
        </div>
        <span className="rounded-lg border border-ink bg-auto-yellow px-3 py-1 text-sm font-extrabold">
          Ask ₹{bargain.ask}
        </span>
      </div>

      {isFinal ? (
        <div className="space-y-3 rounded-xl border border-ink/30 bg-cream p-4">
          <p className="text-sm font-semibold">
            Final offer from Raju: <strong>₹{finalPrice}</strong> (25 min, -5 energy).
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={!canAffordFinal || actionLock}
              onClick={acceptFinalBargain}
              className="flex-1 rounded-xl border-2 border-ink bg-auto-green px-4 py-2.5 text-sm font-bold text-cream disabled:opacity-50 cursor-pointer"
            >
              {canAffordFinal ? `Take it for ₹${finalPrice}` : `Not enough money (₹${state.money})`}
            </button>
            <button
              type="button"
              disabled={actionLock}
              onClick={walkAwayBargain}
              className="flex-1 rounded-xl border-2 border-ink bg-brick px-4 py-2.5 text-sm font-bold text-cream cursor-pointer"
            >
              Walk away (+3 min)
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-ink/75">Your offer (₹)</span>
              <input
                type="number"
                value={offerInput}
                onChange={(e) => setOfferInput(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-ink bg-white px-3 py-2 text-base font-bold"
                placeholder="120"
              />
            </label>
            <label className="col-span-2 block">
              <span className="text-xs font-bold text-ink/75">What do you say? (max 200 chars)</span>
              <input
                type="text"
                maxLength={200}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-ink bg-white px-3 py-2 text-sm"
                placeholder="Bhaiya exam hai, thoda kam kar do please!"
              />
            </label>
          </div>

          {bargainHint && (
            <p className="text-xs font-bold text-brick">{bargainHint}</p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={actionLock || aiBusy}
              className="flex-1 rounded-xl border-2 border-ink bg-auto-green px-4 py-2.5 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] disabled:opacity-60 cursor-pointer"
            >
              {aiBusy ? 'Raju is replying...' : 'Send Offer'}
            </button>
            <button
              type="button"
              disabled={actionLock}
              onClick={walkAwayBargain}
              className="rounded-xl border-2 border-ink bg-cream px-4 py-2.5 text-sm font-bold text-ink cursor-pointer"
            >
              Walk away (+3 min)
            </button>
          </div>
          <p className="text-[11px] text-ink/60">
            Turn 1 needs a fair offer; polite or funny talk softens Raju on the next turn.
            Walking away closes Own Auto permanently for this run.
          </p>
        </form>
      )}
    </div>
  );
}

function CenterScene() {
  const state = useGameStore((s) => s.state);
  const chooseTransport = useGameStore((s) => s.chooseTransport);
  const chooseEventOption = useGameStore((s) => s.chooseEventOption);
  const buyChai = useGameStore((s) => s.buyChai);
  const askSharma = useGameStore((s) => s.askSharma);
  const leaveChai = useGameStore((s) => s.leaveChai);
  const resolveKaka = useGameStore((s) => s.resolveKaka);
  const resolveLastLeg = useGameStore((s) => s.resolveLastLeg);
  const submitGatePlea = useGameStore((s) => s.submitGatePlea);
  const enterGate = useGameStore((s) => s.enterGate);
  const eventNarration = useGameStore((s) => s.eventNarration);
  const eventOffline = useGameStore((s) => s.eventOffline);
  const actionLock = useGameStore((s) => s.actionLock);
  const aiBusy = useGameStore((s) => s.aiBusy);

  const [pleaInput, setPleaInput] = useState('');

  if (state.phase === 'transport') {
    const transports = getAvailableTransports(state);
    return (
      <div className="space-y-3">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 1</p>
          <h2 className="text-2xl font-extrabold">How will you go?</h2>
        </header>
        <div className="grid grid-cols-1 gap-2.5">
          {transports.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={t.disabled || actionLock}
              onClick={() => chooseTransport(t.id)}
              className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-2.5 shadow-[2px_2px_0_#222831] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-between gap-3 transition"
            >
              <div>
                <p className="text-sm font-extrabold text-ink">{t.label}</p>
                <p className="text-xs text-ink/70">{t.disabled ? t.reason : t.notes}</p>
              </div>
              <div className="text-right shrink-0 text-xs font-bold space-x-2">
                <span className="rounded bg-white border border-ink/25 px-1.5 py-0.5">{t.costLabel}</span>
                <span className="rounded bg-white border border-ink/25 px-1.5 py-0.5">{t.minutes} min</span>
                <span className="rounded bg-white border border-ink/25 px-1.5 py-0.5">{t.energyDelta} E</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (state.phase === 'bargain') {
    return <BargainPanel />;
  }

  if (state.phase === 'event' && state.eventId) {
    const ev = getEventById(state.eventId);
    const options = getAvailableEventOptions(state);
    return (
      <div className="space-y-4">
        <header>
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 2 · Complication</p>
            {eventOffline && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink/60">
                <span className="h-1.5 w-1.5 rounded-full bg-brick/70" />
                offline line
              </span>
            )}
          </div>
          <h2 className="text-2xl font-extrabold">{ev.title}</h2>
          <p className="mt-1 text-sm text-ink/80">{eventNarration ?? ev.clue}</p>
        </header>
        <div className="space-y-2.5">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={opt.disabled || actionLock}
              onClick={() => chooseEventOption(opt.id)}
              className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] disabled:opacity-50 cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-extrabold">{opt.label}</p>
                <p className="text-xs text-ink/70">{opt.disabled ? opt.reason : opt.description}</p>
              </div>
              <span className="text-xs font-bold text-brick">Choose →</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (state.phase === 'chai') {
    const asked = state.memory.includes('asked_sharma');
    const canBuyChai = !state.chaiBought && state.money >= CHAI_COST;
    return (
      <div className="space-y-4">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 3 · Optional Stop</p>
          <h2 className="text-2xl font-extrabold">Sharma ji’s Chai Tapri</h2>
          <p className="mt-1 text-sm text-ink/80">
            Quick breather before the final turn. Do either, both, or keep rushing.
          </p>
        </header>
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={!canBuyChai || actionLock}
            onClick={buyChai}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] disabled:opacity-50 cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">Chai + Bun</p>
              <p className="text-xs text-ink/70">
                {state.chaiBought
                  ? 'Already had chai'
                  : state.money < CHAI_COST
                    ? `Need ₹${CHAI_COST}`
                    : '₹15 · +5 min · +15 energy'}
              </p>
            </div>
            <span className="text-xs font-bold text-auto-green">+15 E</span>
          </button>

          <button
            type="button"
            disabled={asked || actionLock}
            onClick={askSharma}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] disabled:opacity-50 cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">Ask about a shortcut</p>
              <p className="text-xs text-ink/70">
                {asked ? 'Shortcut unlocked for last stretch' : 'Free · +2 min (he is always honest)'}
              </p>
            </div>
            <span className="text-xs font-bold text-brick">Free</span>
          </button>

          <button
            type="button"
            disabled={actionLock}
            onClick={leaveChai}
            className="w-full rounded-xl border-2 border-ink bg-auto-green px-4 py-3 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] cursor-pointer"
          >
            Continue toward college →
          </button>
        </div>
      </div>
    );
  }

  if (state.phase === 'kaka') {
    return (
      <div className="space-y-4">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 4 · Hospital Turn</p>
          <h2 className="text-2xl font-extrabold">An old man looks lost</h2>
          <p className="mt-1 text-sm text-ink/80">
            Kaka is searching for the Civil Hospital gate and keeps checking his slip.
          </p>
        </header>
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={actionLock}
            onClick={() => resolveKaka(true)}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">Walk Kaka to the turn</p>
              <p className="text-xs text-ink/70">Free · +10 min · -10 energy</p>
            </div>
            <span className="text-xs font-bold text-ink/70">+10m</span>
          </button>

          <button
            type="button"
            disabled={actionLock}
            onClick={() => resolveKaka(false)}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">Hurry past him</p>
              <p className="text-xs text-ink/70">Free · 0 min · 0 energy</p>
            </div>
            <span className="text-xs font-bold text-ink/70">0m</span>
          </button>
        </div>
      </div>
    );
  }

  if (state.phase === 'lastLeg') {
    const knowsShortcut = state.memory.includes('asked_sharma');
    const rained = state.eventId === 'sudden_rain';
    return (
      <div className="space-y-4">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 5 · Final Stretch</p>
          <h2 className="text-2xl font-extrabold">Reach the college gate</h2>
          <p className="mt-1 text-sm text-ink/80">
            {state.energy < 25
              ? 'Thak gaye! Walking times are 1.5x slower right now.'
              : 'One last sprint before Guard Yadav checks the clock.'}
          </p>
        </header>
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={actionLock}
            onClick={() => resolveLastLeg('main')}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">Main Road</p>
              <p className="text-xs text-ink/70">
                {state.energy < 25 ? '15 min (tired!) · -10 energy' : '10 min · -10 energy'}
              </p>
            </div>
            <span className="text-xs font-bold text-brick">Walk →</span>
          </button>

          <button
            type="button"
            disabled={!knowsShortcut || actionLock}
            onClick={() => resolveLastLeg('shortcut')}
            className="w-full text-left rounded-xl border-2 border-ink bg-cream/80 hover:bg-auto-yellow/25 px-4 py-3 shadow-[2px_2px_0_#222831] disabled:opacity-50 cursor-pointer flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-extrabold">
                Sharma ji’s Shortcut {rained ? '(Muddy)' : ''}
              </p>
              <p className="text-xs text-ink/70">
                {!knowsShortcut
                  ? 'Ask Sharma ji at the chai tapri to unlock'
                  : rained
                    ? `${state.energy < 25 ? '12' : '8'} min · -15 energy (it rained!)`
                    : `${state.energy < 25 ? '8' : '5'} min · -8 energy`}
              </p>
            </div>
            <span className="text-xs font-bold text-auto-green">
              {knowsShortcut ? 'Shortcut →' : 'Locked'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // Gate phase
  const gateStatus = getGateStatus(state);
  const onPleaSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitGatePlea(pleaInput);
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-brick">Beat 6 · College Gate</p>
        <h2 className="text-2xl font-extrabold">Guard Yadav</h2>
      </header>

      {gateStatus === 'needs_plea' ? (
        <form onSubmit={onPleaSubmit} className="space-y-3">
          <p className="text-sm text-ink/85">
            The gate closed at 9:30 AM. You get one last plea.
          </p>
          <input
            type="text"
            maxLength={200}
            value={pleaInput}
            onChange={(e) => setPleaInput(e.target.value)}
            placeholder="Sir bas 2 minute late ho gaya, exam hai..."
            className="w-full rounded-lg border-2 border-ink bg-white px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={actionLock || aiBusy}
            className="w-full rounded-xl border-2 border-ink bg-brick px-4 py-2.5 text-sm font-bold text-cream disabled:opacity-60 cursor-pointer"
          >
            {aiBusy ? 'Yadav is replying...' : 'Make your plea'}
          </button>
        </form>
      ) : (
        <div className="space-y-3 rounded-xl border border-ink/30 bg-cream p-4">
          <p className="text-sm font-semibold">
            {gateStatus === 'on_time' && 'Right on time! Guard Yadav waves you inside.'}
            {gateStatus === 'kaka_saves' && 'Kaka called his son Yadav. The iron gate unlocks!'}
            {gateStatus === 'plea_rejected' && 'Yadav listens, shakes his head, and locks the gate.'}
            {gateStatus === 'too_late' && 'Past 9:35 AM. No exceptions today.'}
          </p>
          <button
            type="button"
            disabled={actionLock}
            onClick={enterGate}
            className="w-full rounded-xl border-2 border-ink bg-auto-green px-4 py-2.5 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] cursor-pointer"
          >
            See Result Slip →
          </button>
        </div>
      )}
    </div>
  );
}

export function Game() {
  const resetGame = useGameStore((s) => s.resetGame);

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-cream text-ink p-3 flex flex-col gap-3">
      <header className="flex items-center justify-between rounded-xl border-2 border-ink bg-white px-4 py-2 shadow-[2px_2px_0_#222831]">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-xl font-extrabold leading-none">Reach If You Can</h1>
          <span className="text-xs font-semibold text-brick italic">You may never reach</span>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="rounded-lg border border-ink/40 bg-cream px-3 py-1 text-xs font-bold hover:bg-auto-yellow/40 cursor-pointer"
        >
          Restart
        </button>
      </header>

      <main className="flex-1 min-h-0 grid grid-cols-[240px_1fr_250px] gap-3">
        <Map />
        <section className="rounded-xl border-2 border-ink bg-white p-5 shadow-[3px_3px_0_#222831] overflow-y-auto">
          <CenterScene />
        </section>
        <Resources />
      </main>

      <Dialogue />
    </div>
  );
}

