import { EventId, TransportId, mulberry32 } from './state';

export interface EventOption {
  id: string;
  label: string;
  description: string;
  costMoney: number;
  costMinutes: number;
  energyDelta: number;
  costBattery: number;
  isWalking: boolean;
  logText: string;
}

export interface GameEvent {
  id: EventId;
  transports: readonly TransportId[];
  clue: string;
  title: string;
  summary: string;
  options: readonly EventOption[];
}

export const EVENTS: readonly GameEvent[] = [
  {
    id: 'bus_breakdown',
    transports: ['bus'],
    clue: 'Bonnet se smoke aa raha hai, driver muttering angrily.',
    title: 'Bus Breakdown',
    summary: 'City bus stalls with engine smoke near the market.',
    options: [
      {
        id: 'wait',
        label: 'Wait for repair',
        description: 'Free · +15 min',
        costMoney: 0,
        costMinutes: 15,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Waited 15 min for the broken-down bus.',
      },
      {
        id: 'get_down_auto',
        label: 'Get down & take auto',
        description: '₹60 · +5 min',
        costMoney: 60,
        costMinutes: 5,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Got off the bus and paid ₹60 for a quick auto.',
      },
    ],
  },
  {
    id: 'rail_crossing',
    transports: ['shared', 'own'],
    clue: 'Door se train ka horn sunai diya — phatak band hone wala hai.',
    title: 'Railway Crossing',
    summary: 'Railway gate slams shut before the auto can cross.',
    options: [
      {
        id: 'wait',
        label: 'Wait for train',
        description: 'Free · +12 min',
        costMoney: 0,
        costMinutes: 12,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Waited 12 min at the railway crossing.',
      },
      {
        id: 'footbridge',
        label: 'Walk the footbridge',
        description: 'Free · +6 min · -15 energy (fare stays paid)',
        costMoney: 0,
        costMinutes: 6,
        energyDelta: -15,
        costBattery: 0,
        isWalking: true,
        logText: 'Left the auto and hurried over the footbridge.',
      },
    ],
  },
  {
    id: 'fuel_low',
    transports: ['bike'],
    clue: 'Fuel needle red pe kaamp raha hai. Rohan awkward smile de raha hai.',
    title: 'Bike Low Fuel',
    summary: "Rohan's bike hits reserve fuel near the flyover.",
    options: [
      {
        id: 'pay_fuel',
        label: 'Buy petrol',
        description: '₹40 · +5 min',
        costMoney: 40,
        costMinutes: 5,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Paid ₹40 for emergency petrol on the way.',
      },
      {
        id: 'push',
        label: 'Push to the bunk',
        description: 'Free · +12 min · -20 energy',
        costMoney: 0,
        costMinutes: 12,
        energyDelta: -20,
        costBattery: 0,
        isWalking: true,
        logText: 'Pushed the bike in the heat to save ₹40.',
      },
    ],
  },
  {
    id: 'sudden_rain',
    transports: ['walk', 'bike', 'bus'],
    clue: 'Achanak aasman kala ho gaya — pehli boondein gir rahi hain.',
    title: 'Sudden Rain',
    summary: 'Heavy morning drizzle hits unexpectedly.',
    options: [
      {
        id: 'wait',
        label: 'Wait under shelter',
        description: 'Free · +10 min',
        costMoney: 0,
        costMinutes: 10,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Took shelter from the sudden rain for 10 min.',
      },
      {
        id: 'go_on',
        label: 'Keep moving in rain',
        description: 'Free · -15 energy (shortcut gets muddy)',
        costMoney: 0,
        costMinutes: 0,
        energyDelta: -15,
        costBattery: 0,
        isWalking: false,
        logText: 'Kept going through the pouring rain.',
      },
    ],
  },
  {
    id: 'crossing_jam',
    transports: ['bus', 'shared', 'own', 'bike'],
    clue: 'Phatak band ho gaya hai — autos aur scooters bumper-to-bumper khade hain!',
    title: 'Phatak Traffic Jam',
    summary: 'The railway barricade is down and a long queue piles up right before the tracks.',
    options: [
      {
        id: 'wait',
        label: 'Wait behind the barricade',
        description: 'Free · +10 min',
        costMoney: 0,
        costMinutes: 10,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Waited 10 min behind the closed railway barricade.',
      },
      {
        id: 'walk_gali',
        label: 'Slip through the side footway',
        description: 'Free · +7 min · -12 energy',
        costMoney: 0,
        costMinutes: 7,
        energyDelta: -12,
        costBattery: 0,
        isWalking: true,
        logText: 'Squeezed past the crossing queue on the side footway.',
      },
    ],
  },
  {
    id: 'wrong_direction',
    transports: ['walk'],
    clue: 'Ek uncle bahut confidence se left taraf ishara kar rahe hain.',
    title: 'Confident Stranger',
    summary: 'A stranger insists there is a faster turn ahead.',
    options: [
      {
        id: 'trust',
        label: 'Trust him',
        description: 'Free · +12 min (detour)',
        costMoney: 0,
        costMinutes: 12,
        energyDelta: 0,
        costBattery: 0,
        isWalking: false,
        logText: 'Trusted the confident stranger and lost 12 min.',
      },
      {
        id: 'check_map',
        label: 'Check phone map',
        description: 'Free · +2 min · -8% battery',
        costMoney: 0,
        costMinutes: 2,
        energyDelta: 0,
        costBattery: 8,
        isWalking: false,
        logText: 'Checked the phone map (-8% battery) and avoided a detour.',
      },
    ],
  },
];

export function getEventById(id: EventId): GameEvent {
  const found = EVENTS.find((ev) => ev.id === id);
  if (!found) {
    throw new Error(`Unknown event id: ${id}`);
  }
  return found;
}

export function getEligibleEvents(transport: TransportId): GameEvent[] {
  return EVENTS.filter((ev) => ev.transports.includes(transport));
}

export function pickEventBySeed(transport: TransportId, seed: number): GameEvent {
  const eligible = getEligibleEvents(transport);
  const first = eligible[0];
  if (!first) {
    throw new Error(`No eligible events for transport: ${transport}`);
  }
  const rng = mulberry32(seed + transport.length * 131);
  const idx = Math.floor(rng() * eligible.length);
  return eligible[idx] ?? first;
}

