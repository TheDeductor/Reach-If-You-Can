import { create } from 'zustand';
import { requestNpcReply } from '../ai/client';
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
import { applyChoice, getGateStatus } from '../game/engine';
import { clearSave, loadSave, writeSave } from '../game/save';
import { GameState, PackItem, Tone, TransportId } from '../game/state';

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
      offline: true,
    };
  }
  if (state.phase === 'chai') {
    return {
      npcId: 'sharma',
      line: getChaiFallback('intro', state.eventId === 'sudden_rain'),
      mood: 'happy',
      offline: true,
    };
  }
  if (state.phase === 'kaka') {
    return {
      npcId: 'kaka',
      line: getKakaFallback('intro'),
      mood: 'worried',
      offline: true,
    };
  }
  if (state.phase === 'gate') {
    const status = getGateStatus(state);
    return {
      npcId: 'yadav',
      line: getYadavFallback(status),
      mood: status === 'on_time' || status === 'kaka_saves' ? 'happy' : 'strict',
      offline: true,
    };
  }
  return {
    npcId: 'narrator',
    line: '8:10 AM. Alarm snooze karna bhaari pad gaya. Choose wisely!',
    mood: 'worried',
    offline: true,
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
  bargainHint: string | null;
  saathiAdvice: string | null;
  saathiOffline: boolean;
  endingReport: ReportResult | null;
  endingReportOffline: boolean;
  lastDelta: ResourceDelta | null;
  deltaSeq: number;

  setPhoneOpen: (open: boolean) => void;
  startGame: () => void;
  resetGame: () => void;
  pickItem: (item: PackItem) => void;
  useItem: () => void;
  callRohan: () => void;
  askSaathi: () => void;
  chooseTransport: (transport: TransportId) => void;
  submitBargain: (rawOffer: string, message: string) => Promise<void>;
  acceptFinalBargain: () => void;
  walkAwayBargain: () => void;
  chooseEventOption: (optionId: string) => void;
  buyChai: () => void;
  askSharma: () => void;
  leaveChai: () => void;
  resolveKaka: (help: boolean) => Promise<void>;
  resolveLastLeg: (route: 'main' | 'shortcut') => void;
  submitGatePlea: (plea: string) => Promise<void>;
  enterGate: () => void;
}

export const useGameStore = create<GameStore>((set, get) => {
  const commit = (
    next: GameState,
    dialogue?: DialogueState,
    extra?: Partial<Pick<GameStore, 'bargainHint' | 'saathiAdvice' | 'saathiOffline' | 'endingReport' | 'endingReportOffline' | 'phoneOpen'>>,
  ) => {
    const prev = get().state;
    const seq = get().deltaSeq + 1;
    const delta = computeDelta(prev, next, seq);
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

  return {
    state: initialState,
    dialogue: getInitialDialogue(initialState),
    phoneOpen: false,
    actionLock: false,
    aiBusy: false,
    bargainHint: null,
    saathiAdvice: null,
    saathiOffline: true,
    endingReport:
      initialState.phase === 'ending' && initialState.endingId
        ? getReportFallback(initialState, initialState.endingId)
        : null,
    endingReportOffline: true,
    lastDelta: null,
    deltaSeq: 0,

    setPhoneOpen: (open) => set({ phoneOpen: open }),

    startGame: () =>
      withLock(() => {
        const next = applyChoice(get().state, { type: 'START' });
        commit(next, {
          npcId: 'narrator',
          line: 'Ek cheez bag mein daal lo — baaki sab raste pe dekha jayega.',
          mood: 'neutral',
          offline: true,
        });
      }),

    resetGame: () =>
      withLock(() => {
        clearSave();
        const fresh = applyChoice(get().state, { type: 'RESTART', seed: makeSeed() });
        const toPack = applyChoice(fresh, { type: 'START' });
        commit(
          toPack,
          {
            npcId: 'narrator',
            line: 'Naya din, wahi rush! Ek cheez bag mein daalo.',
            mood: 'worried',
            offline: true,
          },
          {
            phoneOpen: false,
            bargainHint: null,
            saathiAdvice: null,
            endingReport: null,
          },
        );
      }),

    pickItem: (item) =>
      withLock(() => {
        const next = applyChoice(get().state, { type: 'PICK_ITEM', item });
        if (next === get().state) return;
        commit(next, {
          npcId: 'narrator',
          line: '8:10 AM. Ghar se nikalne ka waqt — kaise jaoge college?',
          mood: 'neutral',
          offline: true,
        });
      }),

    useItem: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'USE_ITEM' });
        if (next === prev) return;
        const line =
          prev.item === 'powerbank'
            ? 'Power bank laga diya! Phone battery +40%.'
            : 'Tiffin kha liya! Energy +25.';
        commit(next, { npcId: 'narrator', line, mood: 'happy', offline: true });
      }),

    callRohan: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'CALL_ROHAN' });
        if (next === prev) return;
        commit(next, {
          npcId: 'rohan',
          line: getRohanCallFallback(),
          mood: 'happy',
          offline: true,
        });
      }),

    askSaathi: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'USE_SAATHI' });
        if (next === prev) return;
        const advice = getSaathiFallback(next);
        commit(
          next,
          { npcId: 'saathi', line: advice, mood: 'neutral', offline: true },
          { saathiAdvice: advice, saathiOffline: true },
        );
      }),

    chooseTransport: (transport) =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'CHOOSE_TRANSPORT', transport });
        if (next === prev) return;
        if (next.phase === 'bargain') {
          commit(
            next,
            { npcId: 'raju', line: getRajuIntroLine(), mood: 'neutral', offline: true },
            { bargainHint: null },
          );
          return;
        }
        if (next.phase === 'event' && next.eventId) {
          commit(next, {
            npcId: transport === 'bike' ? 'rohan' : 'narrator',
            line:
              transport === 'bike'
                ? `${getRohanCallFallback()} ${getEventFallbackNarration(next.eventId, next.memory)}`
                : getEventFallbackNarration(next.eventId, next.memory),
            mood: 'worried',
            offline: true,
          });
        }
      }),

    submitBargain: async (rawOffer, message) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const validation = validateOffer(rawOffer, prev.money);
      if (!validation.valid || validation.value === undefined) {
        set({ bargainHint: validation.hint ?? 'Enter a valid amount.' });
        return;
      }

      // 1. Engine decides outcome strictly from the number FIRST
      const evalRes = evaluateOffer(prev.bargain, validation.value, prev.money);
      const fb = getRajuFallback(evalRes.decision, evalRes.price);
      const next = applyChoice(prev, {
        type: 'BARGAIN_OFFER',
        offer: validation.value,
        message,
      });
      if (next === prev) return;

      set({ aiBusy: true, actionLock: true, bargainHint: null });
      commit(next, {
        npcId: 'raju',
        line: 'Soch raha hoon...',
        mood: evalRes.decision === 'annoyed' ? 'annoyed' : 'neutral',
        offline: false,
      });

      try {
        // 2. AI voices the engine's fixed decision and classifies player tone
        const res = await requestNpcReply(
          {
            npcId: 'raju',
            persona: NPCS.raju.persona,
            situation: `Auto bargaining. Player offered ₹${validation.value}.`,
            decision: evalRes.decision,
            price: evalRes.price,
            turn: evalRes.bargain.turn,
            memory: next.memory,
            playerText: message,
          },
          fb,
        );

        // 3. Tone applies to NEXT turn's floor and records polite_to_raju / rude_to_raju
        const withTone = applyChoice(get().state, {
          type: 'BARGAIN_APPLY_TONE',
          tone: res.data.tone,
        });

        const mood: NpcMood =
          res.data.tone === 'rude' || evalRes.decision === 'annoyed' || evalRes.decision === 'final'
            ? 'annoyed'
            : evalRes.decision === 'accept' || res.data.tone === 'polite' || res.data.tone === 'funny'
              ? 'happy'
              : 'neutral';

        const extraEventLine =
          withTone.phase === 'event' && withTone.eventId
            ? ` — ${getEventFallbackNarration(withTone.eventId, withTone.memory)}`
            : '';

        commit(withTone, {
          npcId: 'raju',
          line: `${res.data.reply}${extraEventLine}`,
          mood,
          tone: res.data.tone,
          offline: res.offline,
        });
      } finally {
        set({ aiBusy: false, actionLock: false });
      }
    },

    acceptFinalBargain: () =>
      withLock(() => {
        const prev = get().state;
        const finalPrice = prev.bargain.agreedPrice ?? prev.bargain.ask;
        const next = applyChoice(prev, { type: 'BARGAIN_ACCEPT_FINAL' });
        if (next === prev || !next.eventId) return;
        commit(
          next,
          {
            npcId: 'raju',
            line: `₹${finalPrice} done! Chalo fast. ${getEventFallbackNarration(next.eventId, next.memory)}`,
            mood: 'neutral',
            offline: true,
          },
          { bargainHint: null },
        );
      }),

    walkAwayBargain: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'BARGAIN_WALK_AWAY' });
        if (next === prev) return;
        commit(
          next,
          { npcId: 'raju', line: getRajuWalkAwayLine(), mood: 'annoyed', offline: true },
          { bargainHint: null },
        );
      }),

    chooseEventOption: (optionId) =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'CHOOSE_EVENT_OPTION', optionId });
        if (next === prev) return;
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('intro', next.eventId === 'sudden_rain'),
          mood: 'happy',
          offline: true,
        });
      }),

    buyChai: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'BUY_CHAI' });
        if (next === prev) return;
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('bought', next.eventId === 'sudden_rain'),
          mood: 'happy',
          offline: true,
        });
      }),

    askSharma: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'ASK_SHARMA' });
        if (next === prev) return;
        commit(next, {
          npcId: 'sharma',
          line: getChaiFallback('shortcut', next.eventId === 'sudden_rain'),
          mood: 'neutral',
          offline: true,
        });
      }),

    leaveChai: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'LEAVE_CHAI' });
        if (next === prev) return;
        commit(next, {
          npcId: 'kaka',
          line: getKakaFallback('intro'),
          mood: 'worried',
          offline: true,
        });
      }),

    resolveKaka: async (help) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const next = applyChoice(prev, { type: 'RESOLVE_KAKA', help });
      if (next === prev) return;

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
        commit(next, {
          npcId: 'yadav',
          line: getYadavFallback(status),
          mood: status === 'on_time' || status === 'kaka_saves' ? 'happy' : 'strict',
          offline: true,
        });
      }),

    submitGatePlea: async (plea) => {
      if (get().actionLock || get().aiBusy) return;
      const prev = get().state;
      const next = applyChoice(prev, { type: 'SUBMIT_GATE_PLEA', plea });
      if (next === prev) return;

      const fbLine = getYadavFallback('plea_rejected');
      set({ aiBusy: true, actionLock: true });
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
            playerText: plea || 'Sir please gate khol dijiye!',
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

    enterGate: () =>
      withLock(() => {
        const prev = get().state;
        const next = applyChoice(prev, { type: 'ENTER_GATE' });
        if (next === prev || !next.endingId) return;
        commit(
          next,
          get().dialogue,
          {
            endingReport: getReportFallback(next, next.endingId),
            endingReportOffline: true,
            phoneOpen: false,
          },
        );
      }),
  };
});

