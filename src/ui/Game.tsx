import { FormEvent, useEffect, useState } from 'react';
import { setRainAmbience } from '../audio/sfx';
import { BARGAIN_MAX_TURNS } from '../game/bargain';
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
import { NpcPortrait } from './NpcPortrait';
import { Resources } from './Resources';

function TicketButton({
  title,
  subtitle,
  stubTop,
  stubBottom,
  serial,
  disabled,
  onClick,
}: {
  title: string;
  subtitle: string;
  stubTop: string;
  stubBottom: string;
  serial: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="bus-ticket w-full text-left rounded-lg px-4 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-stretch justify-between gap-3"
    >
      <div className="min-w-0 flex-1 pr-2">
        <p className="text-[9.5px] font-mono font-bold uppercase tracking-widest text-ink/50">
          {serial}
        </p>
        <p className="text-sm font-extrabold text-ink leading-tight">{title}</p>
        <p className="mt-0.5 text-xs text-ink/75 truncate">{subtitle}</p>
      </div>
      <div className="bus-ticket-stub shrink-0 w-24 pl-3 flex flex-col items-end justify-center text-right">
        <span className="text-xs font-extrabold text-brick leading-tight">{stubTop}</span>
        <span className="text-[11px] font-bold text-ink/75 leading-tight">{stubBottom}</span>
      </div>
    </button>
  );
}

function BargainPanel() {
  const state = useGameStore((s) => s.state);
  const dialogue = useGameStore((s) => s.dialogue);
  const bargainHint = useGameStore((s) => s.bargainHint);
  const submitBargain = useGameStore((s) => s.submitBargain);
  const acceptFinalBargain = useGameStore((s) => s.acceptFinalBargain);
  const walkAwayBargain = useGameStore((s) => s.walkAwayBargain);
  const actionLock = useGameStore((s) => s.actionLock);
  const aiBusy = useGameStore((s) => s.aiBusy);

  const [offerInput, setOfferInput] = useState('120');
  const [messageInput, setMessageInput] = useState('');
  const [offerShake, setOfferShake] = useState(0);

  const { bargain } = state;
  const isFinal = bargain.status === 'final';
  const finalPrice = bargain.agreedPrice ?? bargain.ask;
  const canAffordFinal = state.money >= finalPrice;

  const rajuMood = dialogue.npcId === 'raju' ? dialogue.mood : 'neutral';

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitBargain(offerInput, messageInput);
    if (useGameStore.getState().bargainHint) {
      setOfferShake((n) => n + 1);
    }
    setMessageInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-ink/25 pb-3">
        <div className="flex items-center gap-3">
          <NpcPortrait npcId="raju" mood={rajuMood} size="lg" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
              Auto Stand · Turn {bargain.turn}/{BARGAIN_MAX_TURNS}
            </p>
            <h2 className="text-2xl font-extrabold leading-tight">Bargain with Raju</h2>
            <p className="text-xs text-ink/70">Mood: <strong className="capitalize">{rajuMood}</strong></p>
          </div>
        </div>
        <div className="rounded-lg border-2 border-ink bg-auto-yellow px-3.5 py-1.5 text-center shadow-[2px_2px_0_#222831]">
          <p className="text-[9.5px] font-bold uppercase text-ink/70">Current Ask</p>
          <p className="text-xl font-extrabold leading-none">₹{bargain.ask}</p>
        </div>
      </div>

      {isFinal ? (
        <div className="space-y-3 rounded-xl border-2 border-ink bg-cream p-4">
          <p className="text-sm font-bold">
            Final offer from Raju: <strong>₹{finalPrice}</strong> (25 min, -5 energy).
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={!canAffordFinal || actionLock || aiBusy}
              onClick={() => void acceptFinalBargain()}
              className="flex-1 rounded-xl border-2 border-ink bg-auto-green px-4 py-2.5 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] disabled:opacity-50 cursor-pointer"
            >
              {canAffordFinal ? `Take it for ₹${finalPrice}` : `Not enough money (₹${state.money})`}
            </button>
            <button
              type="button"
              disabled={actionLock || aiBusy}
              onClick={walkAwayBargain}
              className="flex-1 rounded-xl border-2 border-ink bg-brick px-4 py-2.5 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] cursor-pointer"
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
                className={`mt-1 w-full rounded-lg border-2 bg-white px-3 py-2 text-base font-extrabold ${
                  bargainHint ? 'border-brick' : 'border-ink'
                } ${offerShake > 0 ? (offerShake % 2 === 1 ? 'input-shake-a' : 'input-shake-b') : ''}`}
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

          {bargainHint && <p className="text-xs font-bold text-brick">{bargainHint}</p>}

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
              disabled={actionLock || aiBusy}
              onClick={walkAwayBargain}
              className="rounded-xl border-2 border-ink bg-cream px-4 py-2.5 text-sm font-bold text-ink cursor-pointer"
            >
              Walk away (+3 min)
            </button>
          </div>
          <p className="text-[11px] text-ink/60">
            Turn 1 needs a fair offer; polite or funny talk lowers Raju’s floor on the next turn.
            Walking away closes Own Auto for this run.
          </p>
        </form>
      )}
    </div>
  );
}

export function CenterScene() {
  const state = useGameStore((s) => s.state);
  const chooseTransport = useGameStore((s) => s.chooseTransport);
  const chooseEventOption = useGameStore((s) => s.chooseEventOption);
  const buyChai = useGameStore((s) => s.buyChai);
  const askSharma = useGameStore((s) => s.askSharma);
  const leaveChai = useGameStore((s) => s.leaveChai);
  const resolveKaka = useGameStore((s) => s.resolveKaka);
  const resolveLastLeg = useGameStore((s) => s.resolveLastLeg);
  const submitGatePlea = useGameStore((s) => s.submitGatePlea);
  const gatePleaHint = useGameStore((s) => s.gatePleaHint);
  const clearGatePleaHint = useGameStore((s) => s.clearGatePleaHint);
  const enterGate = useGameStore((s) => s.enterGate);
  const eventNarration = useGameStore((s) => s.eventNarration);
  const eventOffline = useGameStore((s) => s.eventOffline);
  const actionLock = useGameStore((s) => s.actionLock);
  const aiBusy = useGameStore((s) => s.aiBusy);

  const [pleaInput, setPleaInput] = useState('');
  const [pleaShake, setPleaShake] = useState(0);

  if (state.phase === 'transport') {
    const transports = getAvailableTransports(state);
    return (
      <div className="space-y-3">
        <header className="flex items-end justify-between border-b-2 border-dashed border-ink/20 pb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brick">Beat 1 · Departure</p>
            <h2 className="text-2xl font-extrabold leading-tight">Pick your ticket</h2>
          </div>
          <span className="text-[10px] font-mono text-ink/55">ROUTE 08:10 → 09:30</span>
        </header>
        <div className="space-y-2.5 px-1">
          {transports.map((t, idx) => (
            <TicketButton
              key={t.id}
              serial={`TICKET 0${idx + 1} · ${t.id.toUpperCase()}`}
              title={t.label}
              subtitle={t.disabled ? (t.reason ?? 'Unavailable') : t.notes}
              stubTop={t.id === 'own' ? 'BARGAIN' : t.costLabel}
              stubBottom={`${t.minutes}m · ${t.energyDelta}E`}
              disabled={t.disabled || actionLock || aiBusy}
              onClick={() => void chooseTransport(t.id)}
            />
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
        <header className="rounded-xl border-2 border-ink bg-cream/80 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
              Beat 2 · Complication
            </p>
            {eventOffline && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink/60">
                <span className="h-1.5 w-1.5 rounded-full bg-brick/70" />
                offline line
              </span>
            )}
          </div>
          <h2 className="mt-1 text-2xl font-extrabold">{ev.title}</h2>
          <p className="mt-1 text-sm text-ink/85 leading-relaxed">{eventNarration ?? ev.clue}</p>
        </header>
        <div className="space-y-3 px-1">
          {options.map((opt, idx) => (
            <TicketButton
              key={opt.id}
              serial={`OPTION 0${idx + 1}`}
              title={opt.label}
              subtitle={opt.disabled ? (opt.reason ?? 'Unavailable') : opt.description}
              stubTop={opt.costMoney > 0 ? `₹${opt.costMoney}` : 'FREE'}
              stubBottom={`+${opt.costMinutes}m`}
              disabled={opt.disabled || actionLock}
              onClick={() => chooseEventOption(opt.id)}
            />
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
        <header className="flex items-center gap-3 border-b-2 border-dashed border-ink/25 pb-3">
          <NpcPortrait npcId="sharma" mood="happy" size="lg" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
              Beat 3 · Optional Stop
            </p>
            <h2 className="text-2xl font-extrabold leading-tight">Sharma ji’s Chai Tapri</h2>
            <p className="text-xs text-ink/75">Do either, both, or keep rushing.</p>
          </div>
        </header>
        <div className="space-y-2.5 px-1">
          <TicketButton
            serial="TAPRI SPECIAL"
            title="Chai + Bun"
            subtitle={
              state.chaiBought
                ? 'Already had chai'
                : state.money < CHAI_COST
                  ? `Need ₹${CHAI_COST}`
                  : 'Quick warm-up before the last stretch'
            }
            stubTop={`₹${CHAI_COST}`}
            stubBottom="+5m · +15E"
            disabled={!canBuyChai || actionLock}
            onClick={buyChai}
          />
          <TicketButton
            serial="LOCAL TIP"
            title="Ask about a shortcut"
            subtitle={
              asked
                ? 'Shortcut unlocked on your map!'
                : 'Sharma ji is always honest about the gali'
            }
            stubTop="FREE"
            stubBottom="+2m"
            disabled={asked || actionLock}
            onClick={askSharma}
          />
          <button
            type="button"
            disabled={actionLock}
            onClick={leaveChai}
            className="w-full rounded-xl border-2 border-ink bg-auto-green px-4 py-3 text-sm font-bold text-cream shadow-[3px_3px_0_#222831] cursor-pointer"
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
        <header className="flex items-center gap-3 border-b-2 border-dashed border-ink/25 pb-3">
          <NpcPortrait npcId="kaka" mood="worried" size="lg" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
              Beat 4 · Hospital Turn
            </p>
            <h2 className="text-2xl font-extrabold leading-tight">An old man looks lost</h2>
            <p className="text-xs text-ink/75">
              Kaka is searching for Civil Hospital and checking his slip.
            </p>
          </div>
        </header>
        <div className="space-y-3 px-1">
          <TicketButton
            serial="CHOICE A"
            title="Walk Kaka to the turn"
            subtitle="Takes time from your exam rush"
            stubTop="FREE"
            stubBottom="+10m · -10E"
            disabled={actionLock || aiBusy}
            onClick={() => void resolveKaka(true)}
          />
          <TicketButton
            serial="CHOICE B"
            title="Hurry past him"
            subtitle="Keep your current clock and energy"
            stubTop="FREE"
            stubBottom="0m · 0E"
            disabled={actionLock || aiBusy}
            onClick={() => void resolveKaka(false)}
          />
        </div>
      </div>
    );
  }

  if (state.phase === 'lastLeg') {
    const knowsShortcut = state.memory.includes('asked_sharma');
    const rained = state.eventId === 'sudden_rain';
    const tired = state.energy < 25;
    return (
      <div className="space-y-4">
        <header className="border-b-2 border-dashed border-ink/25 pb-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
            Beat 5 · Final Stretch
          </p>
          <h2 className="text-2xl font-extrabold">Reach the college gate</h2>
          <p className="text-xs text-ink/75">
            {tired
              ? 'Thak gaye! Walking times are 1.5x slower right now.'
              : 'One last sprint before Guard Yadav locks the iron gate.'}
          </p>
        </header>
        <div className="space-y-3 px-1">
          <TicketButton
            serial="MAIN ROAD"
            title="Main Road"
            subtitle={tired ? 'Slower while exhausted' : 'Reliable paved road to the gate'}
            stubTop="FREE"
            stubBottom={`${tired ? 15 : 10}m · -10E`}
            disabled={actionLock}
            onClick={() => resolveLastLeg('main')}
          />
          <TicketButton
            serial="SHORTCUT GALI"
            title={`Sharma ji’s Shortcut${rained ? ' (Muddy)' : ''}`}
            subtitle={
              !knowsShortcut
                ? 'Ask Sharma ji at the chai tapri to unlock'
                : rained
                  ? 'Muddy after the rain — drains more energy'
                  : 'Fast back-lane straight to the gate'
            }
            stubTop={knowsShortcut ? 'OPEN' : 'LOCKED'}
            stubBottom={
              rained
                ? `${tired ? 12 : 8}m · -15E`
                : `${tired ? 8 : 5}m · -8E`
            }
            disabled={!knowsShortcut || actionLock}
            onClick={() => resolveLastLeg('shortcut')}
          />
        </div>
      </div>
    );
  }

  // Gate phase
  const gateStatus = getGateStatus(state);
  const yadavMood =
    gateStatus === 'on_time' || gateStatus === 'kaka_saves' ? 'happy' : 'strict';
  const onPleaSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitGatePlea(pleaInput);
    if (useGameStore.getState().gatePleaHint) {
      setPleaShake((n) => n + 1);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3 border-b-2 border-dashed border-ink/25 pb-3">
        <NpcPortrait npcId="yadav" mood={yadavMood} size="lg" />
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-brick">
            Beat 6 · College Gate
          </p>
          <h2 className="text-2xl font-extrabold leading-tight">Guard Yadav</h2>
          <p className="text-xs text-ink/75">Rule: Gate closes sharp at 9:30 AM.</p>
        </div>
      </header>

      {gateStatus === 'needs_plea' ? (
        <form onSubmit={onPleaSubmit} className="space-y-3">
          <p className="text-sm font-medium text-ink/85">
            The gate closed at 9:30 AM. You get one last plea.
          </p>
          <input
            type="text"
            maxLength={200}
            value={pleaInput}
            onChange={(e) => {
              setPleaInput(e.target.value);
              if (gatePleaHint) clearGatePleaHint();
            }}
            placeholder="Sir bas 2 minute late ho gaya, exam hai..."
            className={`w-full rounded-lg border-2 bg-white px-3 py-2 text-sm ${
              gatePleaHint ? 'border-brick' : 'border-ink'
            } ${pleaShake > 0 ? (pleaShake % 2 === 1 ? 'input-shake-a' : 'input-shake-b') : ''}`}
          />
          {gatePleaHint && <p className="text-xs font-bold text-brick">{gatePleaHint}</p>}
          <button
            type="submit"
            disabled={actionLock || aiBusy}
            className="w-full rounded-xl border-2 border-ink bg-brick px-4 py-2.5 text-sm font-bold text-cream shadow-[2px_2px_0_#222831] disabled:opacity-60 cursor-pointer"
          >
            {aiBusy ? 'Yadav is replying...' : 'Make your plea'}
          </button>
        </form>
      ) : (
        <div className="space-y-3 rounded-xl border-2 border-ink bg-cream p-4">
          <p className="text-sm font-bold">
            {gateStatus === 'on_time' && 'Right on time! Guard Yadav waves you inside.'}
            {gateStatus === 'kaka_saves' && 'Kaka called his son Yadav. The iron gate unlocks!'}
            {gateStatus === 'plea_rejected' && 'Yadav listens, shakes his head, and locks the gate.'}
            {gateStatus === 'too_late' && 'Past 9:35 AM. No exceptions today.'}
          </p>
          <button
            type="button"
            disabled={actionLock}
            onClick={() => void enterGate()}
            className="w-full rounded-xl border-2 border-ink bg-auto-green px-4 py-2.5 text-sm font-bold text-cream shadow-[3px_3px_0_#222831] cursor-pointer"
          >
            See Exam Entry Slip →
          </button>
        </div>
      )}
    </div>
  );
}

export function Game() {
  const resetGame = useGameStore((s) => s.resetGame);
  const rained = useGameStore((s) => {
    if (s.state.eventId !== 'sudden_rain') return false;
    return !s.state.log.some((l) => l.text.includes('Took shelter from the sudden rain'));
  });
  const forcedRest = useGameStore((s) => s.state.forcedRestOccurred);

  useEffect(() => {
    setRainAmbience(rained);
    return () => setRainAmbience(false);
  }, [rained]);

  return (
    <div className="classic-ui relative h-screen max-h-screen overflow-hidden bg-cream text-ink p-3 flex flex-col gap-3">
      {rained && (
        <div className="rain-overlay fixed inset-0 pointer-events-none opacity-25 z-40" />
      )}
      {forcedRest && (
        <div className="fixed left-1/2 top-3 -translate-x-1/2 z-50 rounded-lg border-2 border-ink bg-brick px-3 py-1 text-xs font-extrabold text-cream shadow-[2px_2px_0_#222831]">
          Exhausted! Forced rest taken (+10m, +20E)
        </div>
      )}

      <header className="relative z-10 flex items-center justify-between rounded-xl border-2 border-ink bg-white px-4 py-2 shadow-[2px_2px_0_#222831]">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-xl font-extrabold leading-none">Reach If You Can</h1>
          <span className="text-xs font-semibold text-brick italic">You may never reach</span>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="rounded-lg border-2 border-ink/50 bg-cream px-3 py-1 text-xs font-bold hover:bg-auto-yellow/40 cursor-pointer"
        >
          Restart
        </button>
      </header>

      <main className="relative z-10 flex-1 min-h-0 grid grid-cols-[250px_minmax(0,1fr)_240px] gap-3">
        <Map />
        <section className="min-w-0 rounded-xl border-2 border-ink bg-white p-5 shadow-[3px_3px_0_#222831] overflow-y-auto flex flex-col justify-center">
          <CenterScene />
        </section>
        <Resources />
      </main>

      <div className="relative z-10">
        <Dialogue />
      </div>
    </div>
  );
}
