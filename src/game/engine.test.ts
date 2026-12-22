import { describe, expect, it } from 'vitest';
import {
  applyBargainTone,
  createBargainState,
  evaluateOffer,
  validateOffer,
} from './bargain';
import { evaluateEnding } from './endings';
import {
  applyChoice,
  getAvailableEventOptions,
  getAvailableTransports,
  getGateStatus,
} from './engine';
import { pickEventBySeed } from './events';
import { SAVE_KEY, StorageLike, clearSave, loadSave, writeSave } from './save';
import {
  Choice,
  GameState,
  createInitialState,
  formatTime,
} from './state';

function runChoices(start: GameState, choices: readonly Choice[]): GameState {
  return choices.reduce((s, c) => applyChoice(s, c), start);
}

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('time formatting', () => {
  it('formats minutes after 8:10 AM correctly', () => {
    expect(formatTime(0)).toBe('8:10 AM');
    expect(formatTime(50)).toBe('9:00 AM');
    expect(formatTime(80)).toBe('9:30 AM');
    expect(formatTime(81)).toBe('9:31 AM');
    expect(formatTime(85)).toBe('9:35 AM');
    expect(formatTime(86)).toBe('9:36 AM');
  });
});

describe('each transport reaches an ending', () => {
  it('bus reaches an ending', () => {
    const end = runChoices(createInitialState(1), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'tiffin' },
      { type: 'CHOOSE_TRANSPORT', transport: 'bus', nextEventId: 'bus_breakdown' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'wait' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
    expect(end.endingId).not.toBeNull();
  });

  it('shared auto reaches an ending', () => {
    const end = runChoices(createInitialState(2), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'shared', nextEventId: 'rail_crossing' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'footbridge' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
    expect(end.endingId).toBe('full_marks_timing');
  });

  it('own auto reaches an ending', () => {
    const end = runChoices(createInitialState(3), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'own' },
      { type: 'BARGAIN_OFFER', offer: 130, nextEventId: 'crossing_jam' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'walk_gali' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
    expect(end.endingId).toBe('mehenga_din');
  });

  it('bike reaches an ending and does not double-charge Rohan call battery', () => {
    const afterCall = runChoices(createInitialState(4), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CALL_ROHAN' },
    ]);
    expect(afterCall.battery).toBe(25);
    expect(afterCall.rohanCalled).toBe(true);

    // Calling Rohan twice is a no-op
    const doubleCall = applyChoice(afterCall, { type: 'CALL_ROHAN' });
    expect(doubleCall).toBe(afterCall);

    // Calling Rohan past Beat 1 (e.g. during event/chai/kaka/lastLeg/gate) is a no-op
    const pastBeat1: GameState = { ...createInitialState(45), phase: 'chai', battery: 30 };
    expect(applyChoice(pastBeat1, { type: 'CALL_ROHAN' })).toBe(pastBeat1);
    expect(applyChoice({ ...pastBeat1, phase: 'event' }, { type: 'CALL_ROHAN' }).battery).toBe(30);
    expect(applyChoice({ ...pastBeat1, phase: 'gate' }, { type: 'CALL_ROHAN' }).battery).toBe(30);

    const afterBike = applyChoice(afterCall, {
      type: 'CHOOSE_TRANSPORT',
      transport: 'bike',
      nextEventId: 'fuel_low',
    });
    expect(afterBike.battery).toBe(25); // no second -5% charge
    expect(afterBike.memory).toContain('paid_rohan');

    const end = runChoices(afterBike, [
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'push' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
    expect(end.endingId).toBe('full_marks_timing');
  });

  it('walk reaches an ending', () => {
    const end = runChoices(createInitialState(5), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'cash' },
      { type: 'CHOOSE_TRANSPORT', transport: 'walk', nextEventId: 'wrong_direction' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'trust' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
    expect(end.endingId).toBe('gate_band');
  });
});

describe('no softlocks: broke player and 0% battery', () => {
  it('broke player (₹0) always has a free option and can finish', () => {
    let s = runChoices(createInitialState(10), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'own' },
      { type: 'BARGAIN_OFFER', offer: 150, nextEventId: 'crossing_jam' },
    ]);
    expect(s.money).toBe(0);

    const opts = getAvailableEventOptions(s);
    expect(opts.some((o) => !o.disabled && o.costMoney === 0)).toBe(true);

    s = runChoices(s, [
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'wait' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(s.phase).toBe('ending');
  });

  it('0% battery player can still finish (wrong_direction trust option free)', () => {
    const zeroBatteryState: GameState = {
      ...createInitialState(11),
      phase: 'transport',
      item: 'cash',
      itemUsed: true,
      battery: 0,
    };

    const transports = getAvailableTransports(zeroBatteryState);
    const bike = transports.find((t) => t.id === 'bike');
    expect(bike?.disabled).toBe(true);
    expect(transports.some((t) => !t.disabled)).toBe(true);

    const atEvent = applyChoice(zeroBatteryState, {
      type: 'CHOOSE_TRANSPORT',
      transport: 'walk',
      nextEventId: 'wrong_direction',
    });
    const evOpts = getAvailableEventOptions(atEvent);
    expect(evOpts.find((o) => o.id === 'check_map')?.disabled).toBe(true);
    expect(evOpts.find((o) => o.id === 'trust')?.disabled).toBe(false);

    const end = runChoices(atEvent, [
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'trust' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.phase).toBe('ending');
  });
});

describe('gate time boundaries: 9:30, 9:31, 9:35, 9:36', () => {
  it('enforces exact 80 / 81 / 85 / 86 minute boundaries', () => {
    expect(evaluateEnding({ minutes: 80, money: 100, energy: 50, memory: [] })).toBe(
      'full_marks_timing',
    );
    expect(evaluateEnding({ minutes: 81, money: 100, energy: 50, memory: [] })).toBe('gate_band');
    expect(
      evaluateEnding({ minutes: 81, money: 100, energy: 50, memory: ['helped_kaka'] }),
    ).toBe('kisi_ne_yaad_rakha');
    expect(evaluateEnding({ minutes: 85, money: 100, energy: 50, memory: [] })).toBe('gate_band');
    expect(
      evaluateEnding({ minutes: 85, money: 100, energy: 50, memory: ['helped_kaka'] }),
    ).toBe('kisi_ne_yaad_rakha');
    expect(
      evaluateEnding({ minutes: 86, money: 100, energy: 50, memory: ['helped_kaka'] }),
    ).toBe('gate_band');
  });

  it('requires one plea at 9:31-9:35 without helped_kaka, then keeps gate shut', () => {
    const lateAtGate: GameState = {
      ...createInitialState(20),
      phase: 'gate',
      minutes: 82,
      memory: ['ignored_kaka'],
    };
    expect(getGateStatus(lateAtGate)).toBe('needs_plea');

    // Cannot bypass plea
    expect(applyChoice(lateAtGate, { type: 'ENTER_GATE' })).toBe(lateAtGate);

    const afterPlea = applyChoice(lateAtGate, {
      type: 'SUBMIT_GATE_PLEA',
      plea: 'Sir bas do minute late ho gaya!',
    });
    expect(afterPlea.gatePleaUsed).toBe(true);
    expect(getGateStatus(afterPlea)).toBe('plea_rejected');

    // Second plea blocked
    expect(applyChoice(afterPlea, { type: 'SUBMIT_GATE_PLEA', plea: 'please' })).toBe(afterPlea);

    const ended = applyChoice(afterPlea, { type: 'ENTER_GATE' });
    expect(ended.phase).toBe('ending');
    expect(ended.endingId).toBe('gate_band');
  });
});

describe('all 5 endings are reachable via real choice sequences', () => {
  it('1. Gate Band (minutes > 85)', () => {
    const end = runChoices(createInitialState(101), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'tiffin' },
      { type: 'CHOOSE_TRANSPORT', transport: 'walk', nextEventId: 'wrong_direction' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'trust' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.minutes).toBe(87);
    expect(end.endingId).toBe('gate_band');
  });

  it('2. Kisi Ne Yaad Rakha (81-85 with helped_kaka)', () => {
    const end = runChoices(createInitialState(102), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'bus', nextEventId: 'bus_breakdown' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'wait' },
      { type: 'BUY_CHAI' },
      { type: 'ASK_SHARMA' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: true },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.minutes).toBe(82);
    expect(end.memory).toContain('helped_kaka');
    expect(end.endingId).toBe('kisi_ne_yaad_rakha');
  });

  it('3. Bas Pahunch Gaye (on time, energy < 20)', () => {
    const end = runChoices(createInitialState(103), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'cash' },
      { type: 'CHOOSE_TRANSPORT', transport: 'walk', nextEventId: 'sudden_rain' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'go_on' },
      { type: 'BUY_CHAI' },
      { type: 'ASK_SHARMA' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'shortcut' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.minutes).toBe(80);
    expect(end.energy).toBe(10);
    expect(end.endingId).toBe('bas_pahunch_gaye');
  });

  it('4. Mehenga Din (on time, energy >= 20, money < 30)', () => {
    const end = runChoices(createInitialState(104), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'own' },
      { type: 'BARGAIN_OFFER', offer: 130, nextEventId: 'rail_crossing' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'wait' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.minutes).toBeLessThanOrEqual(80);
    expect(end.energy).toBeGreaterThanOrEqual(20);
    expect(end.money).toBe(20);
    expect(end.endingId).toBe('mehenga_din');
  });

  it('5. Full Marks Timing (on time, energy >= 20, money >= 30)', () => {
    const end = runChoices(createInitialState(105), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'powerbank' },
      { type: 'CHOOSE_TRANSPORT', transport: 'shared', nextEventId: 'rail_crossing' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'footbridge' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'main' },
      { type: 'ENTER_GATE' },
    ]);
    expect(end.minutes).toBe(46);
    expect(end.money).toBe(110);
    expect(end.energy).toBe(45);
    expect(end.endingId).toBe('full_marks_timing');
  });
});

describe('bargaining rules', () => {
  it('on turn 1 accepts only if offer >= floor + 20 (or >= ask)', () => {
    const b0 = createBargainState(); // ask 180, floor 110 -> turn 1 needs 130
    const counterRes = evaluateOffer(b0, 120, 150);
    expect(counterRes.decision).toBe('counter');
    expect(counterRes.price).toBe(150);
    expect(counterRes.bargain.turn).toBe(1);

    const acceptRes = evaluateOffer(b0, 130, 150);
    expect(acceptRes.decision).toBe('accept');
    expect(acceptRes.price).toBe(130);
  });

  it('on later turns accepts if offer >= floor', () => {
    const b0 = createBargainState();
    const afterTurn1 = evaluateOffer(b0, 100, 150); // counter 140
    expect(afterTurn1.decision).toBe('counter');
    expect(afterTurn1.price).toBe(140);

    const turn2 = evaluateOffer(afterTurn1.bargain, 110, 150);
    expect(turn2.decision).toBe('accept');
    expect(turn2.price).toBe(110);
  });

  it('flags annoyed if offer < 50% of floor and uses a turn', () => {
    const b0 = createBargainState();
    const annoyed = evaluateOffer(b0, 50, 150);
    expect(annoyed.decision).toBe('annoyed');
    expect(annoyed.bargain.turn).toBe(1);
    expect(annoyed.bargain.ask).toBe(180);
  });

  it('caps polite bonus at -20, rude raises by +20, and floor never exceeds ask', () => {
    let b = createBargainState();
    b = applyBargainTone(b, 'polite');
    expect(b.floor).toBe(100);
    b = applyBargainTone(b, 'funny');
    expect(b.floor).toBe(90);
    b = applyBargainTone(b, 'polite'); // capped
    expect(b.floor).toBe(90);

    // Raise repeatedly against a low ask to verify floor <= ask
    let tight = { ...createBargainState(), ask: 120, floor: 110 };
    tight = applyBargainTone(tight, 'rude');
    expect(tight.floor).toBe(120);
  });

  it('reaches final price after turn 3', () => {
    let b = createBargainState();
    const r1 = evaluateOffer(b, 100, 200);
    expect(r1.decision).toBe('counter');
    const r2 = evaluateOffer(r1.bargain, 90, 200);
    expect(r2.decision).toBe('counter');
    const r3 = evaluateOffer(r2.bargain, 90, 200);
    expect(r3.decision).toBe('final');
    expect(r3.bargain.status).toBe('final');
    expect(r3.price).toBe(r3.bargain.ask);
  });

  it('validates empty, negative, decimal, huge, and unaffordable offers without using a turn', () => {
    expect(validateOffer('', 150).valid).toBe(false);
    expect(validateOffer(-10, 150).valid).toBe(false);
    expect(validateOffer('120.5', 150).valid).toBe(false);
    expect(validateOffer(99999, 150).valid).toBe(false);
    expect(validateOffer(180, 150).valid).toBe(false);
    expect(validateOffer(120, 150).valid).toBe(true);
  });

  it('walking away costs 3 min, preserves bargain state, and disables own auto afterwards', () => {
    let s = runChoices(createInitialState(77), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'cash' },
      { type: 'CHOOSE_TRANSPORT', transport: 'own' },
      { type: 'BARGAIN_OFFER', offer: 100 },
    ]);
    expect(s.bargain.turn).toBe(1);
    expect(s.bargain.ask).toBe(140);

    s = applyChoice(s, { type: 'BARGAIN_WALK_AWAY' });
    expect(s.phase).toBe('transport');
    expect(s.minutes).toBe(3);
    expect(s.bargainWalkedAway).toBe(true);
    expect(s.bargain.turn).toBe(1);
    expect(s.bargain.ask).toBe(140);

    const ownOpt = getAvailableTransports(s).find((t) => t.id === 'own');
    expect(ownOpt?.disabled).toBe(true);
    expect(applyChoice(s, { type: 'CHOOSE_TRANSPORT', transport: 'own' })).toBe(s);
  });
});

describe('energy penalties, forced rest, double-click, seed & save', () => {
  it('applies 1.5x rounded-up walking time when energy < 25 and forced rest at 0', () => {
    const lowEnergy: GameState = {
      ...createInitialState(33),
      phase: 'lastLeg',
      minutes: 40,
      energy: 20,
      memory: [],
    };
    const afterMain = applyChoice(lowEnergy, { type: 'RESOLVE_LAST_LEG', route: 'main' });
    expect(afterMain.minutes).toBe(40 + 15); // 10 * 1.5
    expect(afterMain.energy).toBe(10);
    expect(afterMain.tiredWarning).toBe(true);

    const forcedRest: GameState = {
      ...createInitialState(34),
      phase: 'lastLeg',
      minutes: 40,
      energy: 10,
      memory: [],
    };
    const afterZero = applyChoice(forcedRest, { type: 'RESOLVE_LAST_LEG', route: 'main' });
    expect(afterZero.minutes).toBe(40 + 15 + 10); // walking penalty + 10m rest
    expect(afterZero.energy).toBe(20);
    expect(afterZero.forcedRestOccurred).toBe(true);
  });

  it('keeps shortcut muddy after waiting under shelter in sudden_rain', () => {
    const end = runChoices(createInitialState(61), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'tiffin' },
      { type: 'CHOOSE_TRANSPORT', transport: 'bus', nextEventId: 'sudden_rain' },
      { type: 'CHOOSE_EVENT_OPTION', optionId: 'wait' },
      { type: 'ASK_SHARMA' },
      { type: 'LEAVE_CHAI' },
      { type: 'RESOLVE_KAKA', help: false },
      { type: 'RESOLVE_LAST_LEG', route: 'shortcut' },
    ]);
    expect(end.log.some((l) => l.text.includes('Took shelter from the sudden rain'))).toBe(true);
    expect(end.minutes).toBe(40 + 10 + 2 + 8); // muddy shortcut still 8m
    expect(end.energy).toBe(80 - 15 - 15); // muddy shortcut still -15E
  });

  it('prevents double-click re-application across phases', () => {
    const s0 = createInitialState(50);
    const s1 = applyChoice(s0, { type: 'START' });
    expect(applyChoice(s1, { type: 'START' })).toBe(s1);

    const s2 = applyChoice(s1, { type: 'PICK_ITEM', item: 'cash' });
    expect(applyChoice(s2, { type: 'PICK_ITEM', item: 'cash' })).toBe(s2);
    expect(s2.money).toBe(250);
  });

  it('uses saved seed deterministically for events', () => {
    expect(pickEventBySeed('bus', 999).id).toBe(pickEventBySeed('bus', 999).id);
  });

  it('deducts 6% battery for Saathi and disables below 6%', () => {
    const mid: GameState = {
      ...createInitialState(44),
      phase: 'transport',
      battery: 10,
    };
    const afterOne = applyChoice(mid, { type: 'USE_SAATHI' });
    expect(afterOne.battery).toBe(4);
    expect(applyChoice(afterOne, { type: 'USE_SAATHI' })).toBe(afterOne);
  });

  it('persists and validates save with Zod under reach-if-you-can-v1', () => {
    const storage = makeMemoryStorage();
    const state = runChoices(createInitialState(88), [
      { type: 'START' },
      { type: 'PICK_ITEM', item: 'tiffin' },
    ]);
    expect(writeSave(state, storage)).toBe(true);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
    expect(loadSave(1, storage)).toEqual(state);

    // Corrupt JSON recovers cleanly
    storage.setItem(SAVE_KEY, '{bad json');
    expect(loadSave(7, storage).seed).toBe(7);

    // Old version recovers cleanly
    storage.setItem(SAVE_KEY, JSON.stringify({ ...state, version: 0 }));
    expect(loadSave(9, storage).seed).toBe(9);

    clearSave(storage);
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });
});

