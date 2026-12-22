import { Phase } from '../../game/state';
import { IsoCollider, IsoPoint } from './iso';

export type SpotId =
  | 'home'
  | 'stand'
  | 'crossing'
  | 'chai'
  | 'kaka'
  | 'final_turn'
  | 'gate';

export interface LandmarkSpec {
  id: SpotId;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  phases: readonly Phase[];
  promptText: string;
}

export const LANDMARKS: readonly LandmarkSpec[] = [
  {
    id: 'home',
    label: 'Home',
    sublabel: '8:10 AM Start',
    x: 4,
    y: 4,
    phases: ['title', 'pack', 'transport'],
    promptText: 'Pick transport',
  },
  {
    id: 'stand',
    label: 'Auto Stand',
    sublabel: 'Raju & Rohan',
    x: 10,
    y: 5,
    phases: ['bargain'],
    promptText: 'Bargain with Raju',
  },
  {
    id: 'crossing',
    label: 'Crossing',
    sublabel: 'Railway Phatak',
    x: 15,
    y: 10,
    phases: ['event'],
    promptText: 'Handle complication',
  },
  {
    id: 'chai',
    label: 'Chai Tapri',
    sublabel: 'Sharma ji',
    x: 12,
    y: 16,
    phases: ['chai'],
    promptText: 'Stop at chai tapri',
  },
  {
    id: 'kaka',
    label: 'Hospital Turn',
    sublabel: 'Kaka',
    x: 17,
    y: 21,
    phases: ['kaka'],
    promptText: 'Talk to Kaka',
  },
  {
    id: 'final_turn',
    label: 'Final Turn',
    sublabel: 'Main / Gali Fork',
    x: 22,
    y: 24,
    phases: ['lastLeg'],
    promptText: 'Choose final route',
  },
  {
    id: 'gate',
    label: 'College Gate',
    sublabel: 'Guard Yadav · 9:30',
    x: 27,
    y: 27,
    phases: ['gate', 'ending'],
    promptText: 'Meet Guard Yadav',
  },
];

export const PHASE_TO_SPOT: Record<Phase, SpotId> = {
  title: 'home',
  pack: 'home',
  transport: 'home',
  bargain: 'stand',
  event: 'crossing',
  chai: 'chai',
  kaka: 'kaka',
  lastLeg: 'final_turn',
  gate: 'gate',
  ending: 'gate',
};

export function getLandmarkByPhase(phase: Phase): LandmarkSpec {
  const id = PHASE_TO_SPOT[phase];
  return LANDMARKS.find((l) => l.id === id) ?? LANDMARKS[0]!;
}

export function getLandmarkById(id: SpotId): LandmarkSpec {
  return LANDMARKS.find((l) => l.id === id) ?? LANDMARKS[0]!;
}

export const MAIN_ROAD: readonly IsoPoint[] = [
  { x: 4, y: 4 },
  { x: 7, y: 4 },
  { x: 10, y: 5 },
  { x: 13, y: 7 },
  { x: 15, y: 10 },
  { x: 14, y: 13 },
  { x: 12, y: 16 },
  { x: 14, y: 19 },
  { x: 17, y: 21 },
  { x: 20, y: 23 },
  { x: 22, y: 24 },
  { x: 25, y: 25 },
  { x: 27, y: 27 },
];

export const SHORTCUT_GALI: readonly IsoPoint[] = [
  { x: 22, y: 24 },
  { x: 24, y: 21 },
  { x: 27, y: 22.5 },
  { x: 27, y: 27 },
];

export interface BuildingSpec {
  id: string;
  label?: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  roof: string;
  left: string;
  right: string;
  awning?: string;
  kind: 'home' | 'stand' | 'shop' | 'tapri' | 'hospital' | 'college' | 'block';
  collides: boolean;
}

/**
 * Carefully placed strictly OFF the road centerline and objective pads
 * so players can freely walk end-to-end without getting trapped.
 */
export const BUILDINGS: readonly BuildingSpec[] = [
  // 1. Home (top-left of start)
  {
    id: 'b-home',
    label: 'HOME',
    x: 1.5,
    y: 1.2,
    w: 2.6,
    d: 2.0,
    h: 48,
    roof: '#E8A87C',
    left: '#FFF4DC',
    right: '#E5CFA5',
    awning: '#B5472F',
    kind: 'home',
    collides: true,
  },
  // Residential neighbor beside Home
  {
    id: 'b-apt1',
    x: 5.5,
    y: 0.9,
    w: 2.8,
    d: 1.9,
    h: 64,
    roof: '#D9C5A0',
    left: '#F9EBD2',
    right: '#D8C29D',
    awning: '#1F7A4D',
    kind: 'block',
    collides: true,
  },
  // 2. Auto Stand / Bus Stop shelter (north of (10,5))
  {
    id: 'b-stand',
    label: 'AUTO STAND',
    x: 9.2,
    y: 1.9,
    w: 2.8,
    d: 1.7,
    h: 34,
    roof: '#F4B400',
    left: '#FFE28A',
    right: '#C99500',
    kind: 'stand',
    collides: true,
  },
  // South of home / road
  {
    id: 'b-shop1',
    x: 2.2,
    y: 6.3,
    w: 2.6,
    d: 2.2,
    h: 44,
    roof: '#D97B59',
    left: '#F7E7CA',
    right: '#DFC59A',
    awning: '#F4B400',
    kind: 'shop',
    collides: true,
  },
  {
    id: 'b-shop2',
    x: 6.8,
    y: 7.4,
    w: 2.6,
    d: 2.2,
    h: 52,
    roof: '#B5472F',
    left: '#F5E4C3',
    right: '#D5BD93',
    awning: '#1F7A4D',
    kind: 'shop',
    collides: true,
  },
  // Market north of crossing
  {
    id: 'b-crossing-north',
    x: 15.8,
    y: 5.5,
    w: 3.0,
    d: 2.2,
    h: 58,
    roof: '#C9B38C',
    left: '#FFF4DC',
    right: '#DAC49E',
    awning: '#B5472F',
    kind: 'shop',
    collides: true,
  },
  // 4. Sharma ji Chai Tapri (west of (12,16))
  {
    id: 'b-chai',
    label: 'SHARMA CHAI',
    x: 7.8,
    y: 14.3,
    w: 2.6,
    d: 2.2,
    h: 32,
    roof: '#B5472F',
    left: '#FBE8C8',
    right: '#DCBF93',
    awning: '#F4B400',
    kind: 'tapri',
    collides: true,
  },
  // Flats east of crossing -> chai corridor
  {
    id: 'b-flat-mid',
    x: 17.8,
    y: 13.0,
    w: 2.8,
    d: 2.6,
    h: 68,
    roof: '#D6B88D',
    left: '#FFF4DC',
    right: '#DEC8A1',
    awning: '#1F7A4D',
    kind: 'block',
    collides: true,
  },
  // 5. Civil Hospital corner building (east of Kaka at (17,21))
  {
    id: 'b-hospital',
    label: 'CIVIL HOSPITAL',
    x: 19.2,
    y: 17.6,
    w: 3.4,
    d: 2.3,
    h: 62,
    roof: '#DCE7DF',
    left: '#FFFFFF',
    right: '#D6DDD8',
    awning: '#1F7A4D',
    kind: 'hospital',
    collides: true,
  },
  // West of Kaka
  {
    id: 'b-bakery',
    x: 10.6,
    y: 21.0,
    w: 2.8,
    d: 2.3,
    h: 46,
    roof: '#E09F7D',
    left: '#FFF4DC',
    right: '#E0C79C',
    awning: '#B5472F',
    kind: 'shop',
    collides: true,
  },
  // Block between main road & gali shortcut
  {
    id: 'b-gali-corner',
    x: 18.8,
    y: 25.5,
    w: 2.6,
    d: 2.2,
    h: 48,
    roof: '#C9B38C',
    left: '#F7E7CA',
    right: '#D6BE96',
    awning: '#F4B400',
    kind: 'block',
    collides: true,
  },
  // 7. College main building behind Gate
  {
    id: 'b-college',
    label: 'EXAM HALL · 9:30',
    x: 28.6,
    y: 24.4,
    w: 2.8,
    d: 4.8,
    h: 82,
    roof: '#B5472F',
    left: '#FFF4DC',
    right: '#E0CCA5',
    awning: '#1F7A4D',
    kind: 'college',
    collides: true,
  },
];

export const COLLIDERS: readonly IsoCollider[] = BUILDINGS.filter((b) => b.collides).map((b) => ({
  id: b.id,
  x: b.x,
  y: b.y,
  w: b.w,
  d: b.d,
}));

export const INTERACTION_RADIUS = 2.6;

/**
 * Finds the shortest sub-path along MAIN_ROAD between player position and target landmark.
 */
export function buildAutoWalkPath(from: IsoPoint, target: IsoPoint): IsoPoint[] {
  let closestStartIdx = 0;
  let closestStartDist = Infinity;
  let closestEndIdx = 0;
  let closestEndDist = Infinity;

  MAIN_ROAD.forEach((pt, idx) => {
    const ds = Math.hypot(pt.x - from.x, pt.y - from.y);
    if (ds < closestStartDist) {
      closestStartDist = ds;
      closestStartIdx = idx;
    }
    const de = Math.hypot(pt.x - target.x, pt.y - target.y);
    if (de < closestEndDist) {
      closestEndDist = de;
      closestEndIdx = idx;
    }
  });

  const path: IsoPoint[] = [from];
  if (closestStartIdx <= closestEndIdx) {
    for (let i = closestStartIdx; i <= closestEndIdx; i += 1) {
      path.push(MAIN_ROAD[i]!);
    }
  } else {
    for (let i = closestStartIdx; i >= closestEndIdx; i -= 1) {
      path.push(MAIN_ROAD[i]!);
    }
  }
  path.push(target);
  return path;
}

export interface WorldNpcSpec {
  id: 'raju' | 'rohan' | 'sharma' | 'kaka' | 'yadav';
  name: string;
  role: string;
  x: number;
  y: number;
  facing: 1 | -1;
}

export const WORLD_NPCS: readonly WorldNpcSpec[] = [
  { id: 'raju', name: 'Raju', role: 'Auto', x: 10.6, y: 4.1, facing: -1 },
  { id: 'rohan', name: 'Rohan', role: 'Friend', x: 8.6, y: 3.8, facing: 1 },
  { id: 'sharma', name: 'Sharma ji', role: 'Chai', x: 10.8, y: 15.6, facing: 1 },
  { id: 'kaka', name: 'Kaka', role: 'Lost', x: 17.6, y: 20.1, facing: -1 },
  { id: 'yadav', name: 'Guard Yadav', role: 'Gate', x: 27.9, y: 26.2, facing: -1 },
];

export type PropKind =
  | 'tree'
  | 'pole'
  | 'scooter'
  | 'parked_auto'
  | 'cow'
  | 'stools'
  | 'kettle_table'
  | 'barrier_north'
  | 'barrier_south'
  | 'college_arch';

export interface WorldPropSpec {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  color?: string;
}

export const WORLD_PROPS: readonly WorldPropSpec[] = [
  // Trees
  { id: 't1', kind: 'tree', x: 4.8, y: 2.2 },
  { id: 't2', kind: 'tree', x: 13.0, y: 3.4 },
  { id: 't3', kind: 'tree', x: 1.9, y: 10.0 },
  { id: 't4', kind: 'tree', x: 16.5, y: 16.5 },
  { id: 't5', kind: 'tree', x: 13.2, y: 23.8 },
  { id: 't6', kind: 'tree', x: 24.4, y: 20.0 },
  { id: 't7', kind: 'tree', x: 26.2, y: 29.8 },
  { id: 't8', kind: 'tree', x: 22.8, y: 27.8 },

  // Utility poles along street (connected by wires)
  { id: 'p1', kind: 'pole', x: 6.2, y: 2.9 },
  { id: 'p2', kind: 'pole', x: 12.2, y: 6.0 },
  { id: 'p3', kind: 'pole', x: 14.0, y: 12.0 },
  { id: 'p4', kind: 'pole', x: 15.8, y: 18.2 },
  { id: 'p5', kind: 'pole', x: 21.8, y: 22.0 },
  { id: 'p6', kind: 'pole', x: 26.0, y: 24.2 },

  // Parked vehicles
  { id: 'auto1', kind: 'parked_auto', x: 11.4, y: 4.0 },
  { id: 'sc1', kind: 'scooter', x: 7.9, y: 3.9, color: '#1F7A4D' },
  { id: 'sc2', kind: 'scooter', x: 4.9, y: 6.4, color: '#B5472F' },
  { id: 'sc3', kind: 'scooter', x: 19.8, y: 20.3, color: '#F4B400' },

  // Cow resting near hospital turn / Kaka
  { id: 'cow1', kind: 'cow', x: 16.1, y: 22.6 },

  // Chai tapri furniture
  { id: 'kettle1', kind: 'kettle_table', x: 10.7, y: 16.3 },
  { id: 'stool1', kind: 'stools', x: 11.2, y: 17.0 },

  // Railway crossing barrier gates
  { id: 'bar1', kind: 'barrier_north', x: 14.2, y: 9.0 },
  { id: 'bar2', kind: 'barrier_south', x: 16.0, y: 11.2 },

  // College gate arch
  { id: 'arch1', kind: 'college_arch', x: 27.6, y: 26.6 },
];

export const WIRE_PAIRS: ReadonlyArray<[string, string]> = [
  ['p1', 'p2'],
  ['p2', 'p3'],
  ['p3', 'p4'],
  ['p4', 'p5'],
  ['p5', 'p6'],
];

