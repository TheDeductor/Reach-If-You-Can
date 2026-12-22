import { playEventSfx, playSfx, unlockAudio } from '../audio/sfx';
import { stopSpeaking } from '../audio/tts';
import { create } from 'zustand';
import {
  requestDirector,
  requestNpcReply,
  requestReport,
  requestSaathi,
} from '../ai/client';
import {
  ReportResult,
  getChaiFallback,
  getEventFallbackNarration,
  getKakaFallback,
  getRajuFallback,
  getRajuIntroLine,
  getRajuWalkAwayLine,
  getReportFallback,
  getRohanCallFallback,
  getSaathiFallback,
  getYadavFallback,
} from '../data/fallbacks';
import { NPCS, NpcId, NpcMood } from '../data/npcs';
import { evaluateOffer, validateOffer } from '../game/bargain';
import { ENDINGS } from '../game/endings';
import { applyChoice, getGateStatus, getTransportSummary } from '../game/engine';
import { getEligibleEvents, pickEventBySeed } from '../game/events';
import { clearSave, loadSave, writeSave } from '../game/save';
import { EventId, GATE_CLOSE_MINUTES, GameState, PackItem, Tone, TransportId, formatTime } from '../game/state';

export interface DialogueState {
  npcId: NpcId;
  line: string;
  mood: NpcMood;
  tone?: Tone;
  offline: boolean;
}

export interface ResourceDelta {
  money?: number;
  energy?: number;
  battery?: number;
  minutes?: number;
  seq: number;
}

function makeSeed(): number {
  return Math.floor(Math.random() * 1_000_000) + 1;
}

function getInitialDialogue(state: GameState): DialogueState {
  if (state.phase === 'event' && state.eventId) {
    return {
      npcId: 'narrator',
      line: getEventFallbackNarration(state.eventId, state.memory),
      mood: 'worried',
      offline: true,
    };
  }
  if (state.phase === 'bargain') {
    return {
      npcId: 'raju',
      line: getRajuIntroLine(),
      mood: state.bargain.turn >= 2 ? 'annoyed' : 'neutral',
      offline: false,
    };
  }
  if (state.phase === 'chai') {
    return {
      npcId: 'sharma',
      line: getChaiFallback('intro', state.eventId === 'sudden_rain'),
      mood: 'happy',
      offline: false,
    };
  }
  if (state.phase === 'kaka') {
    return {
      npcId: 'kaka',
      line: getKakaFallback('intro'),
      mood: 'worried',
      offline: false,
    };
  }
  if (state.phase === 'gate') {
    const status = getGateStatus(state);
    return {
      npcId: 'yadav',
      line: getYadavFallback(status),
      mood: status === 'on_time' || status === 'kaka_saves' ? 'happy' : 'strict',
      offline: false,
    };
  }
  if (state.phase === 'transport') {
    return {
      npcId: 'narrator',
      line: `${formatTime(state.minutes)}. Ghar se nikalne ka waqt — kaise jaoge college?`,
      mood: 'neutral',
      offline: false,
    };
  }
  if (state.phase === 'lastLeg') {
    const knowsShortcut = state.memory.includes('asked_sharma');
    return {
      npcId: 'narrator',
      line: knowsShortcut
        ? `${formatTime(state.minutes)}. Sharma ji ki gali khuli hai — gate tak ka aakhri dash!`
        : `${formatTime(state.minutes)}. Gate band hone se pehle aakhri dash!`,
      mood: 'worried',
      offline: false,
    };
  }
  return {
    npcId: 'narrator',
    line: '8:10 AM. Alarm snooze karna bhaari pad gaya. Choose wisely!',
    mood: 'worried',
    offline: false,
  };
}

function computeDelta(prev: GameState, next: GameState, seq: number): ResourceDelta | null {
  const delta: ResourceDelta = { seq };
  let changed = false;
  if (next.money !== prev.money) {
    delta.money = next.money - prev.money;
    changed = true;
  }
  if (next.energy !== prev.energy) {
    delta.energy = next.energy - prev.energy;
    changed = true;
  }
  if (next.battery !== prev.battery) {
    delta.battery = next.battery - prev.battery;
    changed = true;
  }
  if (next.minutes !== prev.minutes) {
    delta.minutes = next.minutes - prev.minutes;
    changed = true;
  }
  return changed ? delta : null;
}

const initialState = loadSave(makeSeed());

interface GameStore {
  state: GameState;
  dialogue: DialogueState;
  phoneOpen: boolean;
  actionLock: boolean;
  aiBusy: boolean;
  saathiBusy: boolean;
  reportBusy: boolean;
  eventNarration: string | null;
  eventOffline: boolean;
  bargainHint: string | null;
  gatePleaHint: string | null;
  saathiAdvice: string | null;
  saathiOffline: boolean;
  endingReport: ReportResult | null;
  endingReportOffline: boolean;
  lastDelta: ResourceDelta | null;
  deltaSeq: number;

  setPhoneOpen: (open: boolean) => void;
  clearGatePleaHint: () => void;
  startGame: () => void;
  resetGame: () => void;
  pickItem: (item: PackItem) => void;
  useItem: () => void;
  callRohan: () => void;
  askSaathi: () => Promise<void>;
  chooseTransport: (transport: TransportId) => Promise<void>;
  submitBargain: (rawOffer: string, message: string) => Promise<void>;
  acceptFinalBargain: () => Promise<void>;
  walkAwayBargain: () => void;
  chooseEventOption: (optionId: string) => void;
  buyChai: () => void;
  askSharma: () => void;
  leaveChai: () => void;
  resolveKaka: (help: boolean) => Promise<void>;
  resolveLastLeg: (route: 'main' | 'shortcut') => void;
  submitGatePlea: (plea: string) => Promise<void>;
  enterGate: () => Promise<void>;
}

export const useGameStore = create<GameStore>((set, get) => {
  const commit = (
    next: GameState,
    dialogue?: DialogueState,
    extra?: Partial<
      Pick<
        GameStore,
        | 'bargainHint'
        | 'gatePleaHint'
        | 'saathiAdvice'
        | 'saathiOffline'
        | 'endingReport'
        | 'endingReportOffline'
        | 'phoneOpen'
        | 'eventNarration'
        | 'eventOffline'
      >
    >,
  ) => {
    const prev = get().state;
    const seq = get().deltaSeq + 1;
    const delta = computeDelta(prev, next, seq);
    if (!prev.forcedRestOccurred && next.forcedRestOccurred) {
      playSfx('forced_rest');
    }
    writeSave(next);
    set({
      state: next,
      dialogue: dialogue ?? get().dialogue,
      lastDelta: delta ?? get().lastDelta,
      deltaSeq: delta ? seq : get().deltaSeq,
      ...extra,
    });
  };

  const withLock = (fn: () => void) => {
    if (get().actionLock) {
      return;
    }
    set({ actionLock: true });
    try {
      fn();
    } finally {
      // Short micro-guard prevents accidental double-click bursts on the same frame
      setTimeout(() => {
        set({ actionLock: false });
      }, 180);
    }
  };

  const askDirectorForTransport = async (
    baseState: GameState,
    transport: TransportId,
  ): Promise<{ eventId: EventId; narration: string; offline: boolean }> => {
    const eligible = getEligibleEvents(transport);
    const seeded = pickEventBySeed(transport, baseState.seed);
    const fallback = {
      eventId: seeded.id,
      narration: getEventFallbackNarration(seeded.id, baseState.memory),
    };
    const res = await requestDirector(
      {
        transport,
        time: formatTime(baseState.minutes),
        money: baseState.money,
        energy: baseState.energy,
        battery: baseState.battery,
        memory: baseState.memory,
        eligibleEvents: eligible.map((ev) => ({
          id: ev.id,
          description: `${ev.title} — ${ev.summary}`,
        })),
      },
      fallback,
    );
    return {
      eventId: res.data.eventId,
      narration: res.data.narration,
      offline: res.offline,
    };
  };

  return {
    state: initialState,
    dialogue: getInitialDialogue(initialState),
    phoneOpen: false,
    actionLock: false,
    aiBusy: false,
    saathiBusy: false,
    reportBusy: false,
    eventNarration:
      initialState.phase === 'event' && initialState.eventId
        ? getEventFallbackNarration(initialState.eventId, initialState.memory)
        : null,
    eventOffline: initialState.phase === 'event' && initialState.eventId !== null,
    bargainHint: null,
    gatePleaHint: null,
    saathiAdvice: null,
    saathiOffline: false,
    endingReport:
      initialState.phase === 'ending' && initialState.endingId
        ? getReportFallback(initialState, initialState.endingId)
        : null,
    endingReportOffline: initialState.phase === 'ending' && initialState.endingId !== null,
    lastDelta: null,
    deltaSeq: 0,

    setPhoneOpen: (open) => {
      unlockAudio();
      playSfx(open ? 'phone_open' : 'popup_close');
      set({ phoneOpen: open });
    },
    clearGatePleaHint: () => set({ gatePleaHint: null }),

    startGame: () =>
      withLock(() => {
        unlockAudio();
        playSfx('click');
        const next = applyChoice(get().state, { type: 'START' });
        commit(next, {
          npcId: 'narrator',
          line: 'Ek cheez bag mein daal lo — baaki sab raste pe dekha jayega.',
          mood: 'neutral',
          offline: false,
        });
      }),

    resetGame: () =>
      withLock(() => {
        unlockAudio();
        stopSpeaking();
        playSfx('click');
        clearSave();
        const fresh = applyChoice(get().state, { type: 'RESTART', seed: makeSeed() });
        const toPack = applyChoice(fresh, { type: 'START' });
        commit(
          toPack,
          {
            npcId: 'narrator',
            line: 'Naya din, wahi rush! Ek cheez bag mein daalo.',
            mood: 'worried',
            offline: false,
          },
          {
            phoneOpen: false,
            bargainHint: null,
            gatePleaHint: null,
            saathiAdvice: null,
            saathiOffline: false,
            endingReport: null,
            endingReportOffline: false,
            eventNarration: null,
            eventOffline: false,
          },
        );
      }),

    pickItem: (item) =>
      withLock(() => {
        const next = applyChoice(get().state, { type: 'PICK_ITEM', item });
        if (next === get().state) return;
        playSfx('pack_pick');
        commit(next, {
          npcId: 'narrator',
          line: '8:10 AM. Ghar se nikalne ka waqt — kaise jaoge college?',
          mood: 'neutral',
          offline: false,
        });
      }),

    useItem: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'USE_ITEM' });
        if (next === prev) return;
        playSfx(prev.item === 'powerbank' ? 'charge' : 'energy_up');
        const line =
          prev.item === 'powerbank'
            ? 'Power bank laga diya! Phone battery +40%.'
            : 'Tiffin kha liya! Energy +25.';
        commit(next, { npcId: 'narrator', line, mood: 'happy', offline: false });
      }),

    callRohan: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'CALL_ROHAN' });
        if (next === prev) return;
        playSfx('phone_ring');
        commit(next, {
          npcId: 'rohan',
          line: getRohanCallFallback(),
          mood: 'happy',
          offline: false,
        });
      }),

    askSaathi: async () => {
      if (get().actionLock || get().saathiBusy) return;
      const prev = get().state;
      const next = applyChoice(prev, { type: 'USE_SAATHI' });
      if (next === prev) return;
      playSfx('saathi_ping');
      const fallbackAdvice = getSaathiFallback(next);

      set({ saathiBusy: true, actionLock: true });
      commit(
        next,
        { npcId: 'saathi', line: 'Route calculate kar raha hoon...', mood: 'neutral', offline: false },
        { saathiAdvice: 'Thinking...', saathiOffline: false },
      );

      try {
        const res = await requestSaathi(
          {
            time: formatTime(next.minutes),
            minutesLeft: Math.max(0, GATE_CLOSE_MINUTES - next.minutes),
            money: next.money,
            energy: next.energy,
            battery: next.battery,
            phase: next.phase,
            routes: (() => {
              if (next.phase === 'transport') {
                return getTransportSummary(next).map((r) => ({
                  label: r.label,
                  rupees: r.rupees,
                  minutes: r.minutes,
                  energyCost: r.energyCost,
                  available: r.available,
                }));
              }
              if (next.phase === 'chai') {
                return [
                  {
                    label: 'Chai + Bun (+15 energy)',
                    rupees: '₹15',
                    minutes: 5,
                    energyCost: 0,
                    available: !next.chaiBought && next.money >= 15,
                  },
                  {
                    label: 'Ask Sharma ji for shortcut',
                    rupees: '₹0',
                    minutes: 2,
                    energyCost: 0,
                    available: !next.memory.includes('asked_sharma'),
                  },
                  {
                    label: 'Continue without stopping',
                    rupees: '₹0',
                    minutes: 0,
                    energyCost: 0,
                    available: true,
                  },
                ];
              }
              if (next.phase === 'lastLeg') {
                const tired = next.energy < 25;
                const rained = next.eventId === 'sudden_rain';
                const scBase = rained ? 8 : 5;
                return [
                  {
                    label: 'Main Road',
                    rupees: '₹0',
                    minutes: tired ? 15 : 10,
                    energyCost: 10,
                    available: true,
                  },
                  {
                    label: rained ? 'Shortcut (muddy)' : 'Shortcut gali',
                    rupees: '₹0',
                    minutes: tired ? Math.ceil(scBase * 1.5) : scBase,
                    energyCost: rained ? 15 : 8,
                    available: next.memory.includes('asked_sharma'),
                  },
                ];
              }
              return [];
            })(),
          },
          { advice: fallbackAdvice },
        );
        commit(
          get().state,
          { npcId: 'saathi', line: res.data.advice, mood: 'neutral', offline: res.offline },
          { saathiAdvice: res.data.advice, saathiOffline: res.offline },
        );
      } finally {
        set({ saathiBusy: false, actionLock: false });
      }
    },

    chooseTransport: async (transport) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      if (transport === 'own') {
        const next = applyChoice(prev, { type: 'CHOOSE_TRANSPORT', transport });
        if (next === prev) return;
        playSfx('auto_horn');
        commit(
          next,
          { npcId: 'raju', line: getRajuIntroLine(), mood: 'neutral', offline: false },
          { bargainHint: null },
        );
        return;
      }

      // Check feasibility before calling Director AI
      const dryRun = applyChoice(prev, { type: 'CHOOSE_TRANSPORT', transport });
      if (dryRun === prev) return;

      if (transport === 'bus') playSfx('bus_horn');
      else if (transport === 'bike') playSfx('bike_rev');
      else if (transport === 'shared') playSfx('auto_horn');
      else playSfx('footstep');

      set({ aiBusy: true, actionLock: true });
      commit(prev, {
        npcId: transport === 'bike' ? 'rohan' : 'narrator',
        line: 'Raste ka haal dekh raha hoon...',
        mood: 'worried',
        offline: false,
      });

      try {
        const dir = await askDirectorForTransport(dryRun, transport);
        const next = applyChoice(prev, {
          type: 'CHOOSE_TRANSPORT',
          transport,
          nextEventId: dir.eventId,
        });
        if (next === prev || !next.eventId) return;
        playEventSfx(next.eventId);
        commit(
          next,
          {
            npcId: transport === 'bike' ? 'rohan' : 'narrator',
            line:
              transport === 'bike'
                ? `${getRohanCallFallback()} ${dir.narration}`
                : dir.narration,
            mood: 'worried',
            offline: dir.offline,
          },
          { eventNarration: dir.narration, eventOffline: dir.offline },
        );
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    submitBargain: async (rawOffer, message) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const validation = validateOffer(rawOffer, prev.money);
      if (!validation.valid || validation.value === undefined) {
        playSfx('error');
        set({ bargainHint: validation.hint ?? 'Enter a valid amount.' });
        return;
      }

      // 1. Engine decides outcome strictly from the number FIRST
      const evalRes = evaluateOffer(prev.bargain, validation.value, prev.money);
      const fb = getRajuFallback(evalRes.decision, evalRes.price);

      set({ aiBusy: true, actionLock: true, bargainHint: null });
      commit(prev, {
        npcId: 'raju',
        line: 'Soch raha hoon...',
        mood: evalRes.decision === 'annoyed' ? 'annoyed' : 'neutral',
        offline: false,
      });

      try {
        const dryNext = applyChoice(prev, {
          type: 'BARGAIN_OFFER',
          offer: validation.value,
          message,
        });
        if (dryNext === prev) return;

        // 2. AI voices the engine's fixed decision and classifies player tone
        //    (and when accepted, Director picks/narrates the complication in parallel using post-fare state)
        const [dirResult, res] = await Promise.all([
          evalRes.decision === 'accept'
            ? askDirectorForTransport(dryNext, 'own')
            : Promise.resolve(null),
          requestNpcReply(
            {
              npcId: 'raju',
              persona: NPCS.raju.persona,
              situation: `Auto bargaining. Player offered ₹${validation.value}.`,
              decision: evalRes.decision,
              price: evalRes.price,
              turn: evalRes.bargain.turn,
              memory: dryNext.memory,
              playerText: message,
            },
            fb,
          ),
        ]);

        const next = dirResult
          ? applyChoice(prev, {
              type: 'BARGAIN_OFFER',
              offer: validation.value,
              message,
              nextEventId: dirResult.eventId,
            })
          : dryNext;
        if (next === prev) return;

        // 3. Tone applies to NEXT turn's floor and records polite_to_raju / rude_to_raju
        const withTone = applyChoice(next, {
          type: 'BARGAIN_APPLY_TONE',
          tone: res.data.tone,
        });

        const mood: NpcMood =
          res.data.tone === 'rude' || evalRes.decision === 'annoyed' || evalRes.decision === 'final'
            ? 'annoyed'
            : evalRes.decision === 'accept' || res.data.tone === 'polite' || res.data.tone === 'funny'
              ? 'happy'
              : 'neutral';

        commit(
          withTone,
          {
            npcId: 'raju',
            line: res.data.reply,
            mood,
            tone: res.data.tone,
            offline: res.offline,
          },
          dirResult
            ? { eventNarration: dirResult.narration, eventOffline: dirResult.offline }
            : undefined,
        );
        if (dirResult) {
          playSfx('cash');
          playSfx('auto_horn', 0.85);
          playEventSfx(dirResult.eventId);
        } else if (evalRes.decision === 'annoyed') {
          playSfx('error', 0.7);
        } else {
          playSfx('click');
        }
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    acceptFinalBargain: async () => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const dryRun = applyChoice(prev, { type: 'BARGAIN_ACCEPT_FINAL' });
      if (dryRun === prev) return;

      const finalPrice = prev.bargain.agreedPrice ?? prev.bargain.ask;
      set({ aiBusy: true, actionLock: true, bargainHint: null });
      commit(prev, {
        npcId: 'raju',
        line: 'Chalo nikalte hain...',
        mood: 'neutral',
        offline: false,
      });

      try {
        const dir = await askDirectorForTransport(dryRun, 'own');
        const next = applyChoice(prev, {
          type: 'BARGAIN_ACCEPT_FINAL',
          nextEventId: dir.eventId,
        });
        if (next === prev || !next.eventId) return;
        playSfx('cash');
        playSfx('auto_horn', 0.85);
        playEventSfx(next.eventId);
        commit(
          next,
          {
            npcId: 'raju',
            line: `₹${finalPrice} done! Chalo fast.`,
            mood: 'neutral',
            offline: false,
          },
          { eventNarration: dir.narration, eventOffline: dir.offline, bargainHint: null },
        );
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    walkAwayBargain: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'BARGAIN_WALK_AWAY' });
        if (next === prev) return;
        playSfx('footstep');
        commit(
          next,
          { npcId: 'raju', line: getRajuWalkAwayLine(), mood: 'annoyed', offline: false },
          { bargainHint: null },
        );
      }),

    chooseEventOption: (optionId) =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'CHOOSE_EVENT_OPTION', optionId });
        if (next === prev) return;
        if (next.money < prev.money) playSfx('cash');
        else if (optionId === 'check_map') playSfx('saathi_ping');
        else if (optionId === 'footbridge' || optionId === 'push' || optionId === 'walk_gali') playSfx('footstep');
        else playSfx('click');
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('intro', next.eventId === 'sudden_rain'),
          mood: 'happy',
          offline: false,
        });
      }),

    buyChai: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'BUY_CHAI' });
        if (next === prev) return;
        playSfx('chai_pour');
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('bought', next.eventId === 'sudden_rain'),
          mood: 'happy',
          offline: false,
        });
      }),

    askSharma: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'ASK_SHARMA' });
        if (next === prev) return;
        playSfx('shortcut_found');
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('shortcut', next.eventId === 'sudden_rain'),
          mood: 'neutral',
          offline: false,
        });
      }),

    leaveChai: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'LEAVE_CHAI' });
        if (next === prev) return;
        playSfx('footstep');
        commit(next, {
          npcId: 'kaka',
          line: getKakaFallback('intro'),
          mood: 'worried',
          offline: false,
        });
      }),

    resolveKaka: async (help) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const next = applyChoice(prev, { type: 'RESOLVE_KAKA', help });
      if (next === prev) return;
      playSfx(help ? 'kaka_help' : 'kaka_ignore');

      const fbLine = getKakaFallback(help ? 'help' : 'ignore');
      set({ aiBusy: true, actionLock: true });
      commit(next, {
        npcId: 'kaka',
        line: '...',
        mood: help ? 'happy' : 'worried',
        offline: false,
      });

      try {
        const res = await requestNpcReply(
          {
            npcId: 'kaka',
            persona: NPCS.kaka.persona,
            situation: help
              ? 'Student paused their exam rush to guide Kaka toward Civil Hospital.'
              : 'Student hurried past Kaka without helping.',
            decision: help ? 'helped' : 'ignored',
            memory: next.memory,
            playerText: help ? 'Kaka chalo main rasta dikha deta hoon.' : 'Sorry kaka, exam ke liye late ho raha hoon.',
          },
          { reply: fbLine, tone: help ? 'polite' : 'neutral' },
        );
        commit(get().state, {
          npcId: 'kaka',
          line: res.data.reply,
          mood: help ? 'happy' : 'worried',
          offline: res.offline,
        });
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    resolveLastLeg: (route) =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'RESOLVE_LAST_LEG', route });
        if (next === prev) return;
        const status = getGateStatus(next);
        playSfx(route === 'shortcut' ? 'shortcut_found' : 'footstep');
        if (status === 'on_time' || status === 'kaka_saves') {
          playSfx('gate_open', 0.85);
        } else if (status === 'too_late') {
          playSfx('gate_lock', 0.9);
        }
        commit(next, {
          npcId: 'yadav',
          line: getYadavFallback(status),
          mood: status === 'on_time' || status === 'kaka_saves' ? 'happy' : 'strict',
          offline: false,
        });
      }),

    submitGatePlea: async (plea) => {
      if (get().actionLock || get().aiBusy) return;
      const trimmed = plea.trim();
      if (trimmed.length === 0) {
        playSfx('error');
        set({ gatePleaHint: 'Type a quick plea to Guard Yadav first.' });
        return;
      }
      const prev = get().state;
      const next = applyChoice(prev, { type: 'SUBMIT_GATE_PLEA', plea: trimmed });
      if (next === prev) return;
      playSfx('gate_lock');

      const fbLine = getYadavFallback('plea_rejected');
      set({ aiBusy: true, actionLock: true, gatePleaHint: null });
      commit(next, {
        npcId: 'yadav',
        line: 'Ghadi dekh raha hoon...',
        mood: 'strict',
        offline: false,
      });

      try {
        const res = await requestNpcReply(
          {
            npcId: 'yadav',
            persona: NPCS.yadav.persona,
            situation: 'Student arrived between 9:31 and 9:35 AM without helping Kaka. Gate stays SHUT.',
            decision: 'reject',
            memory: next.memory,
            playerText: trimmed,
          },
          { reply: fbLine, tone: 'neutral' },
        );
        commit(get().state, {
          npcId: 'yadav',
          line: res.data.reply,
          mood: 'strict',
          tone: res.data.tone,
          offline: res.offline,
        });
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    enterGate: async () => {
      if (get().actionLock || get().reportBusy) return;
      const prev = get().state;
      const next = applyChoice(prev, { type: 'ENTER_GATE' });
      if (next === prev || !next.endingId) return;

      const endingInfo = ENDINGS[next.endingId];
      const fallback = getReportFallback(next, next.endingId);
      set({ reportBusy: true, actionLock: true });
      commit(next, get().dialogue, {
        endingReport: fallback,
        endingReportOffline: false,
        phoneOpen: false,
      });

      try {
        const res = await requestReport(
          {
            endingId: next.endingId,
            endingTitle: endingInfo.title,
            endingSubtitle: endingInfo.subtitle,
            arrivalTime: formatTime(next.minutes),
            money: next.money,
            energy: next.energy,
            battery: next.battery,
            memory: next.memory,
            log: next.log,
          },
          fallback,
        );
        set({
          endingReport: res.data,
          endingReportOffline: res.offline,
        });
      } finally {
        set({ reportBusy: false, actionLock: false });
      }
    },
  };
});

