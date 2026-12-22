import { BargainDecision, BargainState, Tone, createDefaultBargainState } from './state';

export const BARGAIN_ASK = 180;
export const BARGAIN_BASE_FLOOR = 110;
export const BARGAIN_MAX_TURNS = 3;
export const BARGAIN_MAX_FLOOR_BONUS = -20; // polite/funny max total reduction
export const BARGAIN_MIN_FLOOR = BARGAIN_BASE_FLOOR + BARGAIN_MAX_FLOOR_BONUS; // 90
export const BARGAIN_TURN1_EXTRA = 20;
export const BARGAIN_WALK_AWAY_MINUTES = 3;
export const BARGAIN_MAX_INPUT = 10000;

export function createBargainState(): BargainState {
  return createDefaultBargainState();
}

export interface OfferValidationResult {
  valid: boolean;
  value?: number;
  hint?: string;
}

export function validateOffer(raw: string | number, availableMoney: number): OfferValidationResult {
  const text = typeof raw === 'number' ? String(raw) : raw.trim();
  if (text.length === 0) {
    return { valid: false, hint: 'Enter a fare amount in ₹.' };
  }

  const parsed = Number(text);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return { valid: false, hint: 'Enter a whole number in ₹.' };
  }
  if (parsed <= 0) {
    return { valid: false, hint: 'Offer must be more than ₹0.' };
  }
  if (parsed > BARGAIN_MAX_INPUT) {
    return { valid: false, hint: 'That amount is way too high.' };
  }
  if (parsed > availableMoney) {
    return { valid: false, hint: `You only have ₹${availableMoney} right now.` };
  }

  return { valid: true, value: parsed };
}

export function applyBargainTone(bargain: BargainState, tone: Tone): BargainState {
  if (bargain.status !== 'active') {
    return bargain;
  }

  let nextFloor = bargain.floor;
  let nextBonus = bargain.floorBonus;

  if (tone === 'polite' || tone === 'funny') {
    const remainingBonus = BARGAIN_MAX_FLOOR_BONUS - bargain.floorBonus; // <= 0
    if (remainingBonus < 0) {
      const delta = Math.max(-10, remainingBonus);
      nextFloor = Math.max(BARGAIN_MIN_FLOOR, bargain.floor + delta);
      nextBonus = bargain.floorBonus + delta;
    }
  } else if (tone === 'rude') {
    nextFloor = bargain.floor + 20;
  }

  // Floor can never exceed the current ask.
  nextFloor = Math.min(nextFloor, bargain.ask);

  return {
    ...bargain,
    floor: nextFloor,
    floorBonus: nextBonus,
  };
}

export interface EvaluateOfferResult {
  bargain: BargainState;
  decision: BargainDecision;
  price: number;
}

export function evaluateOffer(
  bargain: BargainState,
  offer: number,
  availableMoney: number,
): EvaluateOfferResult {
  const isTurnOne = bargain.turn === 0;
  const acceptThreshold = isTurnOne ? bargain.floor + BARGAIN_TURN1_EXTRA : bargain.floor;
  const nextTurn = bargain.turn + 1;

  if (offer >= bargain.ask || offer >= acceptThreshold) {
    const price = Math.min(offer, bargain.ask, availableMoney);
    return {
      decision: 'accept',
      price,
      bargain: {
        ...bargain,
        turn: nextTurn,
        status: 'accepted',
        agreedPrice: price,
      },
    };
  }

  if (offer < bargain.floor * 0.5) {
    if (nextTurn >= BARGAIN_MAX_TURNS) {
      return {
        decision: 'final',
        price: bargain.ask,
        bargain: {
          ...bargain,
          turn: nextTurn,
          status: 'final',
          agreedPrice: bargain.ask,
        },
      };
    }
    return {
      decision: 'annoyed',
      price: bargain.ask,
      bargain: {
        ...bargain,
        turn: nextTurn,
        floor: Math.min(bargain.floor, bargain.ask),
      },
    };
  }

  const rounded = Math.round(((bargain.ask + offer) / 2) / 10) * 10;
  const counter = Math.min(bargain.ask, Math.max(bargain.floor, rounded));
  const clampedFloor = Math.min(bargain.floor, counter);

  if (nextTurn >= BARGAIN_MAX_TURNS) {
    return {
      decision: 'final',
      price: counter,
      bargain: {
        ...bargain,
        ask: counter,
        floor: clampedFloor,
        turn: nextTurn,
        status: 'final',
        agreedPrice: counter,
      },
    };
  }

  return {
    decision: 'counter',
    price: counter,
    bargain: {
      ...bargain,
      ask: counter,
      floor: clampedFloor,
      turn: nextTurn,
    },
  };
}

