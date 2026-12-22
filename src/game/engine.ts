import {
  BARGAIN_MIN_FLOOR,
  BARGAIN_WALK_AWAY_MINUTES,
  applyBargainTone,
  evaluateOffer,
  validateOffer,
} from './bargain';
import { evaluateEnding } from './endings';
import { EventOption, getEligibleEvents, getEventById, pickEventBySeed } from './events';
import {
  Choice,
  EventId,
  GATE_CLOSE_MINUTES,
  GATE_GRACE_MINUTES,
  GameState,
  PackItem,
  TransportId,
  addMemory,
  appendLog,
  applyTimeAndEnergy,
  clamp,
  createInitialState,
  formatTime,
} from './state';

export const BUS_COST = 20;
export const SHARED_AUTO_COST = 40;
export const BIKE_FUEL_COST = 50;
export const ROHAN_CALL_BATTERY_COST = 5;
export const SAATHI_BATTERY_COST = 6;
export const CHAI_COST = 15;
export const POWERBANK_BATTERY_GAIN = 40;
export const TIFFIN_ENERGY_GAIN = 25;
export const CASH_ITEM_GAIN = 100;

export interface TransportSpec {
  id: TransportId;
  label: string;
  costLabel: string;
  moneyCost: number;
  minutes: number;
  energyDelta: number;
  batteryCost: number;
  isWalking: boolean;
  notes: string;
}

export const TRANSPORTS: readonly TransportSpec[] = [
  {
    id: 'bus',
    label: 'City Bus',
    costLabel: '₹20',
    moneyCost: BUS_COST,
    minutes: 40,
    energyDelta: -15,
    batteryCost: 0,
    isWalking: false,
    notes: 'Cheap, breakdown/delay risk',
  },
  {
    id: 'shared',
    label: 'Shared Auto',
    costLabel: '₹40',
    moneyCost: SHARED_AUTO_COST,
    minutes: 30,
    energyDelta: -10,
    batteryCost: 0,
    isWalking: false,
    notes: 'Fast and reliable',
  },
  {
    id: 'own',
    label: 'Own Auto (Bargain)',
    costLabel: 'Bargain (₹180 ask)',
    moneyCost: 0,
    minutes: 25,
    energyDelta: -5,
    batteryCost: 0,
    isWalking: false,
    notes: 'Talk Raju down in 3 turns',
  },
  {
    id: 'bike',
    label: "Rohan's Bike",
    costLabel: '₹50 fuel',
    moneyCost: BIKE_FUEL_COST,
    minutes: 30,
    energyDelta: -5,
    batteryCost: ROHAN_CALL_BATTERY_COST,
    isWalking: false,
    notes: 'Call Rohan (-5% battery once)',
  },
  {
    id: 'walk',
    label: 'Walk',
    costLabel: 'Free',
    moneyCost: 0,
    minutes: 65,
    energyDelta: -55,
    batteryCost: 0,
    isWalking: true,
    notes: 'Always available, heavy energy hit',
  },
];

export interface TransportOptionView extends TransportSpec {
  disabled: boolean;
  reason?: string;
}

export function getAvailableTransports(state: GameState): TransportOptionView[] {
  return TRANSPORTS.map((spec) => {
    if (spec.id === 'own' && state.bargainWalkedAway) {
      return { ...spec, disabled: true, reason: 'You walked away from Raju' };
    }
    if (spec.id === 'own' && state.money < BARGAIN_MIN_FLOOR) {
      return {
        ...spec,
        disabled: true,
        reason: `Need at least ₹${BARGAIN_MIN_FLOOR} to start a bargain (you have ₹${state.money})`,
      };
    }
    if (spec.id === 'bike') {
      if (state.money < spec.moneyCost) {
        return { ...spec, disabled: true, reason: `Need ₹${spec.moneyCost} for fuel` };
      }
      if (!state.rohanCalled && state.battery < spec.batteryCost) {
        return { ...spec, disabled: true, reason: `Need ${spec.batteryCost}% battery to call Rohan` };
      }
      return { ...spec, disabled: false };
    }
    if (spec.moneyCost > 0 && state.money < spec.moneyCost) {
      return { ...spec, disabled: true, reason: `Need ₹${spec.moneyCost}` };
    }
    return { ...spec, disabled: false };
  });
}

export function getTransportSummary(state: GameState): Array<{
  id: TransportId;
  label: string;
  rupees: string;
  minutes: number;
  energyCost: number;
  available: boolean;
}> {
  return getAvailableTransports(state).map((t) => ({
    id: t.id,
    label: t.label,
    rupees: t.id === 'own' ? `₹${BARGAIN_MIN_FLOOR}-₹180 (bargain)` : `₹${t.moneyCost}`,
    minutes: t.isWalking && state.energy < 25 ? Math.ceil(t.minutes * 1.5) : t.minutes,
    energyCost: Math.abs(t.energyDelta),
    available: !t.disabled,
  }));
}

export type GateStatus = 'on_time' | 'kaka_saves' | 'needs_plea' | 'plea_rejected' | 'too_late';

export function getGateStatus(state: GameState): GateStatus {
  if (state.minutes <= GATE_CLOSE_MINUTES) {
    return 'on_time';
  }
  if (state.minutes <= GATE_GRACE_MINUTES) {
    if (state.memory.includes('helped_kaka')) {
      return 'kaka_saves';
    }
    return state.gatePleaUsed ? 'plea_rejected' : 'needs_plea';
  }
  return 'too_late';
}

export interface EventOptionView extends EventOption {
  disabled: boolean;
  reason?: string;
}

export function getAvailableEventOptions(state: GameState): EventOptionView[] {
  if (!state.eventId) {
    return [];
  }
  const ev = getEventById(state.eventId);
  return ev.options.map((opt) => {
    if (opt.costMoney > 0 && state.money < opt.costMoney) {
      return { ...opt, disabled: true, reason: `Need ₹${opt.costMoney}` };
    }
    if (opt.costBattery > 0 && state.battery < opt.costBattery) {
      return { ...opt, disabled: true, reason: `Need ${opt.costBattery}% battery` };
    }
    return { ...opt, disabled: false };
  });
}

function resolveNextEventId(transport: TransportId, seed: number, candidate?: EventId): EventId {
  if (candidate) {
    const eligible = getEligibleEvents(transport);
    if (eligible.some((ev) => ev.id === candidate)) {
      return candidate;
    }
  }
  return pickEventBySeed(transport, seed).id;
}

function applyItemPack(state: GameState, item: PackItem): GameState {
  if (item === 'cash') {
    return {
      ...state,
      phase: 'transport',
      item,
      itemUsed: true,
      money: state.money + CASH_ITEM_GAIN,
      log: appendLog(state, 'Packed extra ₹100 cash.'),
    };
  }
  const label = item === 'powerbank' ? 'power bank (+40% battery)' : 'tiffin (+25 energy)';
  return {
    ...state,
    phase: 'transport',
    item,
    itemUsed: false,
    log: appendLog(state, `Packed ${label}.`),
  };
}

function enterEventFromOwnAuto(
  state: GameState,
  agreedPrice: number,
  nextEventId?: EventId,
): GameState {
  const moneyAfter = state.money - agreedPrice;
  if (moneyAfter < 0) {
    return state;
  }
  const te = applyTimeAndEnergy(state.minutes, state.energy, 25, -5, false);
  const eventId = resolveNextEventId('own', state.seed, nextEventId);
  const restNote = te.forcedRestOccurred ? ' (Forced rest: +10 min, +20 energy)' : '';
  return {
    ...state,
    phase: 'event',
    transport: 'own',
    eventId,
    money: moneyAfter,
    minutes: te.minutes,
    energy: te.energy,
    tiredWarning: te.tiredWarning,
    forcedRestOccurred: state.forcedRestOccurred || te.forcedRestOccurred,
    log: [
      ...state.log,
      {
        time: formatTime(state.minutes),
        text: `Took Raju's auto for ₹${agreedPrice}.${restNote}`,
      },
    ],
  };
}

export function applyChoice(state: GameState, choice: Choice): GameState {
  switch (choice.type) {
    case 'START': {
      if (state.phase !== 'title') {
        return state;
      }
      return {
        ...state,
        phase: 'pack',
      };
    }

    case 'RESTART': {
      return createInitialState(choice.seed);
    }

    case 'PICK_ITEM': {
      if (state.phase !== 'pack') {
        return state;
      }
      return applyItemPack(state, choice.item);
    }

    case 'USE_ITEM': {
      if (
        state.item === null ||
        state.itemUsed ||
        state.phase === 'title' ||
        state.phase === 'pack' ||
        state.phase === 'ending'
      ) {
        return state;
      }
      if (state.item === 'powerbank') {
        return {
          ...state,
          itemUsed: true,
          battery: clamp(state.battery + POWERBANK_BATTERY_GAIN, 0, 100),
          log: appendLog(state, 'Used power bank (+40% battery).'),
        };
      }
      if (state.item === 'tiffin') {
        const nextEnergy = clamp(state.energy + TIFFIN_ENERGY_GAIN, 0, 100);
        return {
          ...state,
          itemUsed: true,
          energy: nextEnergy,
          tiredWarning: nextEnergy < 25,
          log: appendLog(state, 'Ate tiffin (+25 energy).'),
        };
      }
      return state;
    }

    case 'CALL_ROHAN': {
      if (
        state.rohanCalled ||
        state.battery < ROHAN_CALL_BATTERY_COST ||
        state.phase === 'title' ||
        state.phase === 'pack' ||
        state.phase === 'ending'
      ) {
        return state;
      }
      return {
        ...state,
        rohanCalled: true,
        battery: clamp(state.battery - ROHAN_CALL_BATTERY_COST, 0, 100),
        log: appendLog(state, 'Called Rohan (-5% battery).'),
      };
    }

    case 'USE_SAATHI': {
      if (
        state.battery < SAATHI_BATTERY_COST ||
        state.phase === 'title' ||
        state.phase === 'pack' ||
        state.phase === 'ending'
      ) {
        return state;
      }
      return {
        ...state,
        battery: clamp(state.battery - SAATHI_BATTERY_COST, 0, 100),
        log: appendLog(state, 'Asked Saathi for route advice (-6% battery).'),
      };
    }

    case 'CHOOSE_TRANSPORT': {
      if (state.phase !== 'transport') {
        return state;
      }
      if (choice.transport === 'own') {
        if (state.bargainWalkedAway) {
          return state;
        }
        return {
          ...state,
          phase: 'bargain',
          transport: 'own',
        };
      }

      const spec = TRANSPORTS.find((t) => t.id === choice.transport);
      if (!spec) {
        return state;
      }
      if (state.money < spec.moneyCost) {
        return state;
      }

      let nextBattery = state.battery;
      let rohanCalled = state.rohanCalled;
      let memory = state.memory;

      if (spec.id === 'bike') {
        if (!rohanCalled) {
          if (state.battery < ROHAN_CALL_BATTERY_COST) {
            return state;
          }
          nextBattery = clamp(state.battery - ROHAN_CALL_BATTERY_COST, 0, 100);
          rohanCalled = true;
        }
        memory = addMemory(memory, 'paid_rohan');
      }

      const te = applyTimeAndEnergy(
        state.minutes,
        state.energy,
        spec.minutes,
        spec.energyDelta,
        spec.isWalking,
      );
      const eventId = resolveNextEventId(spec.id, state.seed, choice.nextEventId);
      const tiredTag = spec.isWalking && state.energy < 25 ? ' (Thak gaye: slower walk)' : '';
      const restNote = te.forcedRestOccurred ? ' (Forced rest: +10 min, +20 energy)' : '';

      return {
        ...state,
        phase: 'event',
        transport: spec.id,
        eventId,
        money: state.money - spec.moneyCost,
        minutes: te.minutes,
        energy: te.energy,
        battery: nextBattery,
        rohanCalled,
        memory,
        tiredWarning: te.tiredWarning,
        forcedRestOccurred: state.forcedRestOccurred || te.forcedRestOccurred,
        log: [
          ...state.log,
          {
            time: formatTime(state.minutes),
            text: `Chose ${spec.label} (${spec.costLabel}).${tiredTag}${restNote}`,
          },
        ],
      };
    }

    case 'BARGAIN_APPLY_TONE': {
      if (state.phase !== 'bargain' && state.phase !== 'event') {
        return state;
      }
      const nextBargain =
        state.phase === 'bargain' ? applyBargainTone(state.bargain, choice.tone) : state.bargain;
      let memory = state.memory;
      if (choice.tone === 'polite' || choice.tone === 'funny') {
        memory = addMemory(memory, 'polite_to_raju');
      } else if (choice.tone === 'rude') {
        memory = addMemory(memory, 'rude_to_raju');
      }
      return {
        ...state,
        bargain: nextBargain,
        memory,
      };
    }

    case 'BARGAIN_OFFER': {
      if (state.phase !== 'bargain' || state.bargain.status !== 'active') {
        return state;
      }
      const validation = validateOffer(choice.offer, state.money);
      if (!validation.valid || validation.value === undefined) {
        return state;
      }
      const result = evaluateOffer(state.bargain, validation.value, state.money);
      if (result.decision === 'accept') {
        return enterEventFromOwnAuto(
          {
            ...state,
            bargain: result.bargain,
          },
          result.price,
          choice.nextEventId,
        );
      }
      return {
        ...state,
        bargain: result.bargain,
      };
    }

    case 'BARGAIN_ACCEPT_FINAL': {
      if (state.phase !== 'bargain' || state.bargain.status !== 'final') {
        return state;
      }
      const finalPrice = state.bargain.agreedPrice ?? state.bargain.ask;
      if (state.money < finalPrice) {
        return state;
      }
      return enterEventFromOwnAuto(
        {
          ...state,
          bargain: { ...state.bargain, status: 'accepted', agreedPrice: finalPrice },
        },
        finalPrice,
        choice.nextEventId,
      );
    }

    case 'BARGAIN_WALK_AWAY': {
      if (state.phase !== 'bargain') {
        return state;
      }
      const nextMinutes = state.minutes + BARGAIN_WALK_AWAY_MINUTES;
      return {
        ...state,
        phase: 'transport',
        transport: null,
        bargainWalkedAway: true,
        minutes: nextMinutes,
        log: appendLog(state, 'Walked away from Raju (-3 min lost).', state.minutes),
      };
    }

    case 'CHOOSE_EVENT_OPTION': {
      if (state.phase !== 'event' || !state.eventId) {
        return state;
      }
      const ev = getEventById(state.eventId);
      const opt = ev.options.find((o) => o.id === choice.optionId);
      if (!opt) {
        return state;
      }
      if (state.money < opt.costMoney || state.battery < opt.costBattery) {
        return state;
      }
      const te = applyTimeAndEnergy(
        state.minutes,
        state.energy,
        opt.costMinutes,
        opt.energyDelta,
        opt.isWalking,
      );
      const restNote = te.forcedRestOccurred ? ' (Forced rest: +10 min, +20 energy)' : '';
      return {
        ...state,
        phase: 'chai',
        money: state.money - opt.costMoney,
        battery: clamp(state.battery - opt.costBattery, 0, 100),
        minutes: te.minutes,
        energy: te.energy,
        tiredWarning: te.tiredWarning,
        forcedRestOccurred: state.forcedRestOccurred || te.forcedRestOccurred,
        log: [
          ...state.log,
          {
            time: formatTime(state.minutes),
            text: `${opt.logText}${restNote}`,
          },
        ],
      };
    }

    case 'BUY_CHAI': {
      if (state.phase !== 'chai' || state.chaiBought || state.money < CHAI_COST) {
        return state;
      }
      const te = applyTimeAndEnergy(state.minutes, state.energy, 5, 15, false);
      return {
        ...state,
        chaiBought: true,
        money: state.money - CHAI_COST,
        minutes: te.minutes,
        energy: te.energy,
        tiredWarning: te.tiredWarning,
        log: appendLog(state, 'Had chai + bun at Sharma ji tapri (₹15, +15 energy).', state.minutes),
      };
    }

    case 'ASK_SHARMA': {
      if (state.phase !== 'chai' || state.memory.includes('asked_sharma')) {
        return state;
      }
      return {
        ...state,
        minutes: state.minutes + 2,
        memory: addMemory(state.memory, 'asked_sharma'),
        log: appendLog(state, 'Asked Sharma ji about the shortcut (+2 min).', state.minutes),
      };
    }

    case 'LEAVE_CHAI': {
      if (state.phase !== 'chai') {
        return state;
      }
      return {
        ...state,
        phase: 'kaka',
      };
    }

    case 'RESOLVE_KAKA': {
      if (state.phase !== 'kaka') {
        return state;
      }
      if (choice.help) {
        const te = applyTimeAndEnergy(state.minutes, state.energy, 10, -10, false);
        const restNote = te.forcedRestOccurred ? ' (Forced rest: +10 min, +20 energy)' : '';
        return {
          ...state,
          phase: 'lastLeg',
          minutes: te.minutes,
          energy: te.energy,
          memory: addMemory(state.memory, 'helped_kaka'),
          tiredWarning: te.tiredWarning,
          forcedRestOccurred: state.forcedRestOccurred || te.forcedRestOccurred,
          log: [
            ...state.log,
            {
              time: formatTime(state.minutes),
              text: `Helped Kaka find directions to Civil Hospital.${restNote}`,
            },
          ],
        };
      }
      return {
        ...state,
        phase: 'lastLeg',
        memory: addMemory(state.memory, 'ignored_kaka'),
        log: appendLog(state, 'Walked past Kaka without stopping.'),
      };
    }

    case 'RESOLVE_LAST_LEG': {
      if (state.phase !== 'lastLeg') {
        return state;
      }
      const knowsShortcut = state.memory.includes('asked_sharma');
      if (choice.route === 'shortcut' && !knowsShortcut) {
        return state;
      }

      const rained = state.eventId === 'sudden_rain';
      const baseMinutes =
        choice.route === 'main' ? 10 : rained ? 8 : 5;
      const energyDelta =
        choice.route === 'main' ? -10 : rained ? -15 : -8;

      const te = applyTimeAndEnergy(state.minutes, state.energy, baseMinutes, energyDelta, true);
      const label =
        choice.route === 'main'
          ? 'Took the main road to college gate.'
          : rained
            ? 'Took the muddy shortcut after the rain.'
            : 'Took Sharma ji’s shortcut to college gate.';
      const tiredTag = state.energy < 25 ? ' (Thak gaye: slower walk)' : '';
      const restNote = te.forcedRestOccurred ? ' (Forced rest: +10 min, +20 energy)' : '';

      return {
        ...state,
        phase: 'gate',
        minutes: te.minutes,
        energy: te.energy,
        tiredWarning: te.tiredWarning,
        forcedRestOccurred: state.forcedRestOccurred || te.forcedRestOccurred,
        log: [
          ...state.log,
          {
            time: formatTime(state.minutes),
            text: `${label}${tiredTag}${restNote}`,
          },
        ],
      };
    }

    case 'SUBMIT_GATE_PLEA': {
      if (state.phase !== 'gate' || getGateStatus(state) !== 'needs_plea') {
        return state;
      }
      const trimmed = choice.plea.replace(/\s+/g, ' ').trim().slice(0, 200);
      return {
        ...state,
        gatePleaUsed: true,
        log: appendLog(
          state,
          trimmed.length > 0
            ? `Pleaded with Guard Yadav: "${trimmed}"`
            : 'Tried pleading with Guard Yadav at the closed gate.',
        ),
      };
    }

    case 'ENTER_GATE': {
      if (state.phase !== 'gate') {
        return state;
      }
      if (getGateStatus(state) === 'needs_plea') {
        return state;
      }
      const endingId = evaluateEnding(state);
      return {
        ...state,
        phase: 'ending',
        endingId,
      };
    }
  }
}

