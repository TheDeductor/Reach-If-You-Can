import { z } from 'zod';
import { GameState, createInitialState } from './state';

export const SAVE_KEY = 'reach-if-you-can-v1';

const LogEntrySchema = z.object({
  time: z.string(),
  text: z.string(),
});

const MemoryTagSchema = z.enum([
  'helped_kaka',
  'ignored_kaka',
  'rude_to_raju',
  'polite_to_raju',
  'paid_rohan',
  'asked_sharma',
]);

const BargainStateSchema = z.object({
  ask: z.number().finite(),
  floor: z.number().finite(),
  turn: z.number().int().min(0).max(3),
  floorBonus: z.number().finite(),
  status: z.enum(['active', 'accepted', 'final']),
  agreedPrice: z.number().finite().nullable(),
});

export const GameStateSchema = z.object({
  version: z.literal(1),
  phase: z.enum([
    'title',
    'pack',
    'transport',
    'bargain',
    'event',
    'chai',
    'kaka',
    'lastLeg',
    'gate',
    'ending',
  ]),
  minutes: z.number().finite().min(0),
  money: z.number().finite().min(0),
  energy: z.number().finite().min(0).max(100),
  battery: z.number().finite().min(0).max(100),
  item: z.enum(['powerbank', 'tiffin', 'cash']).nullable(),
  itemUsed: z.boolean(),
  transport: z.enum(['bus', 'shared', 'own', 'bike', 'walk']).nullable(),
  eventId: z
    .enum([
      'bus_breakdown',
      'rail_crossing',
      'fuel_low',
      'sudden_rain',
      'crossing_jam',
      'wrong_direction',
    ])
    .nullable(),
  memory: z.array(MemoryTagSchema).max(8),
  log: z.array(LogEntrySchema),
  seed: z.number().finite(),
  bargain: BargainStateSchema,
  bargainWalkedAway: z.boolean(),
  rohanCalled: z.boolean(),
  chaiBought: z.boolean(),
  gatePleaUsed: z.boolean(),
  endingId: z
    .enum([
      'gate_band',
      'kisi_ne_yaad_rakha',
      'bas_pahunch_gaye',
      'mehenga_din',
      'full_marks_timing',
    ])
    .nullable(),
  tiredWarning: z.boolean(),
  forcedRestOccurred: z.boolean(),
});

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadSave(fallbackSeed: number, storage: StorageLike | null = getBrowserStorage()): GameState {
  if (!storage) {
    return createInitialState(fallbackSeed);
  }
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) {
      return createInitialState(fallbackSeed);
    }
    const parsed: unknown = JSON.parse(raw);
    const result = GameStateSchema.safeParse(parsed);
    if (!result.success) {
      return createInitialState(fallbackSeed);
    }
    return result.data;
  } catch {
    return createInitialState(fallbackSeed);
  }
}

export function writeSave(state: GameState, storage: StorageLike | null = getBrowserStorage()): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage: StorageLike | null = getBrowserStorage()): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}

