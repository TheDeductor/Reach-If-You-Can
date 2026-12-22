export type Phase =
  | 'title'
  | 'pack'
  | 'transport'
  | 'bargain'
  | 'event'
  | 'chai'
  | 'kaka'
  | 'lastLeg'
  | 'gate'
  | 'ending';

export type PackItem = 'powerbank' | 'tiffin' | 'cash';

export type TransportId = 'bus' | 'shared' | 'own' | 'bike' | 'walk';

export type EventId =
  | 'bus_breakdown'
  | 'rail_crossing'
  | 'fuel_low'
  | 'sudden_rain'
  | 'crossing_jam'
  | 'wrong_direction';

export type MemoryTag =
  | 'helped_kaka'
  | 'ignored_kaka'
  | 'rude_to_raju'
  | 'polite_to_raju'
  | 'paid_rohan'
  | 'asked_sharma';

export type Tone = 'polite' | 'funny' | 'neutral' | 'rude';

export type EndingId =
  | 'gate_band'
  | 'kisi_ne_yaad_rakha'
  | 'bas_pahunch_gaye'
  | 'mehenga_din'
  | 'full_marks_timing';

export interface LogEntry {
  time: string;
  text: string;
}

export type BargainStatus = 'active' | 'accepted' | 'final';

export interface BargainState {
  ask: number;
  floor: number;
  turn: number;
  floorBonus: number;
  status: BargainStatus;
  agreedPrice: number | null;
}

export interface GameState {
  version: 1;
  phase: Phase;
  minutes: number;
  money: number;
  energy: number;
  battery: number;
  item: PackItem | null;
  itemUsed: boolean;
  transport: TransportId | null;
  eventId: EventId | null;
  memory: MemoryTag[];
  log: LogEntry[];
  seed: number;
  bargain: BargainState;
  bargainWalkedAway: boolean;
  rohanCalled: boolean;
  chaiBought: boolean;
  gatePleaUsed: boolean;
  endingId: EndingId | null;
  tiredWarning: boolean;
  forcedRestOccurred: boolean;
}

export type BargainDecision = 'accept' | 'counter' | 'annoyed' | 'final';

export type Choice =
  | { type: 'START' }
  | { type: 'PICK_ITEM'; item: PackItem }
  | { type: 'USE_ITEM' }
  | { type: 'CALL_ROHAN' }
  | { type: 'USE_SAATHI' }
  | { type: 'CHOOSE_TRANSPORT'; transport: TransportId; nextEventId?: EventId }
  | { type: 'BARGAIN_OFFER'; offer: number; message?: string; nextEventId?: EventId }
  | { type: 'BARGAIN_APPLY_TONE'; tone: Tone }
  | { type: 'BARGAIN_ACCEPT_FINAL'; nextEventId?: EventId }
  | { type: 'BARGAIN_WALK_AWAY' }
  | { type: 'CHOOSE_EVENT_OPTION'; optionId: string }
  | { type: 'BUY_CHAI' }
  | { type: 'ASK_SHARMA' }
  | { type: 'LEAVE_CHAI' }
  | { type: 'RESOLVE_KAKA'; help: boolean }
  | { type: 'RESOLVE_LAST_LEG'; route: 'main' | 'shortcut' }
  | { type: 'SUBMIT_GATE_PLEA'; plea: string }
  | { type: 'ENTER_GATE' }
  | { type: 'RESTART'; seed: number };

export const START_CLOCK_MINUTES = 8 * 60 + 10; // 8:10 AM
export const GATE_CLOSE_MINUTES = 80; // 9:30 AM
export const GATE_GRACE_MINUTES = 85; // 9:35 AM
export const START_MONEY = 150;
export const START_ENERGY = 80;
export const START_BATTERY = 30;
export const MAX_MEMORY_TAGS = 8;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function formatTime(minutesAfterStart: number): string {
  const total = START_CLOCK_MINUTES + Math.max(0, Math.round(minutesAfterStart));
  const hour24 = Math.floor(total / 60) % 24;
  const mins = total % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${mins.toString().padStart(2, '0')} ${suffix}`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDefaultBargainState(): BargainState {
  return {
    ask: 180,
    floor: 110,
    turn: 0,
    floorBonus: 0,
    status: 'active',
    agreedPrice: null,
  };
}

export function createInitialState(seed = 42): GameState {
  return {
    version: 1,
    phase: 'title',
    minutes: 0,
    money: START_MONEY,
    energy: START_ENERGY,
    battery: START_BATTERY,
    item: null,
    itemUsed: false,
    transport: null,
    eventId: null,
    memory: [],
    log: [],
    seed,
    bargain: createDefaultBargainState(),
    bargainWalkedAway: false,
    rohanCalled: false,
    chaiBought: false,
    gatePleaUsed: false,
    endingId: null,
    tiredWarning: false,
    forcedRestOccurred: false,
  };
}

export function addMemory(memory: readonly MemoryTag[], tag: MemoryTag): MemoryTag[] {
  const without = memory.filter((t) => t !== tag);
  return [...without, tag].slice(-MAX_MEMORY_TAGS);
}

export function appendLog(state: GameState, text: string, minutesOverride?: number): LogEntry[] {
  const time = formatTime(minutesOverride ?? state.minutes);
  return [...state.log, { time, text }];
}

export interface TimeEnergyResult {
  minutes: number;
  energy: number;
  tiredWarning: boolean;
  forcedRestOccurred: boolean;
  actualMinutesAdded: number;
}

export function applyTimeAndEnergy(
  currentMinutes: number,
  currentEnergy: number,
  baseMinutes: number,
  energyDelta: number,
  isWalking: boolean,
): TimeEnergyResult {
  const wasTired = currentEnergy < 25;
  const walkMinutes =
    isWalking && wasTired ? Math.ceil(baseMinutes * 1.5) : baseMinutes;

  let minutes = currentMinutes + walkMinutes;
  let energy = clamp(currentEnergy + energyDelta, 0, 100);
  let forcedRestOccurred = false;

  if (energy === 0 && energyDelta < 0) {
    minutes += 10;
    energy = clamp(energy + 20, 0, 100);
    forcedRestOccurred = true;
  }

  return {
    minutes,
    energy,
    tiredWarning: energy < 25,
    forcedRestOccurred,
    actualMinutesAdded: minutes - currentMinutes,
  };
}

