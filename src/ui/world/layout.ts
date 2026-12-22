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
  order: number;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  phases: readonly Phase[];
  promptText: string;
}

/**
 * Scaled ~56-unit winding S-curve street (matches vertical map blueprint):
 * 1. Home -> 2. Auto Stand -> 3. Rail Crossing -> 4. Chai Tapri
 * -> 5. Hospital Turn -> 6. Final Turn -> 7. College Gate
 */
export const LANDMARKS: readonly LandmarkSpec[] = [
  {
    id: 'home',
    order: 0,
    label: '1. Home',
    sublabel: '8:10 AM Start',
    x: 6,
    y: 6,
    phases: ['title', 'pack', 'transport'],
    promptText: 'Pick transport',
  },
  {
    id: 'stand',
    order: 1,
    label: '2. Auto Stand',
    sublabel: 'Raju & Rohan',
    x: 17,
    y: 9,
    phases: ['bargain'],
    promptText: 'Bargain with Raju',
  },
  {
    id: 'crossing',
    order: 2,
    label: '3. Rail Crossing',
    sublabel: 'Stop Before Phatak',
    x: 24,
    y: 15,
    phases: ['event'],
    promptText: 'Stop at rail barricade',
  },
  {
    id: 'chai',
    order: 3,
    label: '4. Chai Tapri',
    sublabel: 'Sharma ji',
    x: 19,
    y: 30,
    phases: ['chai'],
    promptText: 'Stop at chai tapri',
  },
  {
    id: 'kaka',
    order: 4,
    label: '5. Hospital Turn',
    sublabel: 'Kaka',
    x: 31,
    y: 38,
    phases: ['kaka'],
    promptText: 'Talk to Kaka',
  },
  {
    id: 'final_turn',
    order: 5,
    label: '6. Final Turn',
    sublabel: 'Main / Gali Fork',
    x: 42,
    y: 43,
    phases: ['lastLeg'],
    promptText: 'Choose final route',
  },
  {
    id: 'gate',
    order: 6,
    label: '7. College Gate',
    sublabel: 'Guard Yadav · 9:30',
    x: 52,
    y: 50,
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

export const SPOT_ORDER: Record<SpotId, number> = {
  home: 0,
  stand: 1,
  crossing: 2,
  chai: 3,
  kaka: 4,
  final_turn: 5,
  gate: 6,
};

export function getLandmarkByPhase(phase: Phase): LandmarkSpec {
  const id = PHASE_TO_SPOT[phase];
  return LANDMARKS.find((l) => l.id === id) ?? LANDMARKS[0]!;
}

/** Winding S-curve main road centerline (~68 iso units arc length) */
export const MAIN_ROAD: readonly IsoPoint[] = [
  { x: 6, y: 6 },
  { x: 10, y: 6.2 },
  { x: 14, y: 7.5 },
  { x: 17, y: 9 },
  { x: 20.5, y: 11.5 },
  { x: 24, y: 15 },
  { x: 26, y: 19 },
  { x: 24.5, y: 23 },
  { x: 21, y: 26.5 },
  { x: 19, y: 30 },
  { x: 22.5, y: 33.5 },
  { x: 27, y: 36 },
  { x: 31, y: 38 },
  { x: 36, y: 40.5 },
  { x: 42, y: 43 },
  { x: 46.5, y: 45.8 },
  { x: 50, y: 48.2 },
  { x: 52, y: 50 },
];

/** Narrow Gali Shortcut branching from Final Turn behind the corner shop straight to the College Gate */
export const SHORTCUT_GALI: readonly IsoPoint[] = [
  { x: 42, y: 43 },
  { x: 44.5, y: 39.5 },
  { x: 48.5, y: 40.2 },
  { x: 51.5, y: 43.8 },
  { x: 52, y: 50 },
];

export const CORRIDOR_HALF_WIDTH = 2.6;
export const GALI_HALF_WIDTH = 1.35;

/** Minimum distance from point (x,y) to polyline */
export function distanceToPolyline(px: number, py: number, pts: readonly IsoPoint[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / lenSq));
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const d = Math.hypot(px - cx, py - cy);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Finds the player's longitudinal progress index along MAIN_ROAD (0..MAIN_ROAD.length-1)
 * used to clamp forward progress strictly behind the active phase blocker.
 */
export function roadProgressAlongMain(px: number, py: number): number {
  let bestDist = Infinity;
  let bestT = 0;
  for (let i = 1; i < MAIN_ROAD.length; i += 1) {
    const a = MAIN_ROAD[i - 1]!;
    const b = MAIN_ROAD[i]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const segT = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / lenSq));
    const cx = a.x + abx * segT;
    const cy = a.y + aby * segT;
    const d = Math.hypot(px - cx, py - cy);
    if (d < bestDist) {
      bestDist = d;
      bestT = i - 1 + segT;
    }
  }
  return bestT;
}

/** Strict corridor check: keeps player inside road (or unlocked gali) so no wandering into empty space */
export function isInsideWalkableCorridor(
  x: number,
  y: number,
  knowsShortcut: boolean,
): boolean {
  if (distanceToPolyline(x, y, MAIN_ROAD) <= CORRIDOR_HALF_WIDTH) {
    return true;
  }
  if (knowsShortcut && distanceToPolyline(x, y, SHORTCUT_GALI) <= GALI_HALF_WIDTH) {
    return true;
  }
  return false;
}

export interface PhaseBlockerSpec {
  spotId: SpotId;
  x: number;
  y: number;
  maxRoadIndex: number; // player cannot walk past this index while spotId is active
  kind: 'cones' | 'barrier' | 'cow_cones' | 'gate_closed';
  label: string;
}

/** Visible soft blockers placed just past each objective until its phase is resolved */
export const PHASE_BLOCKERS: readonly PhaseBlockerSpec[] = [
  { spotId: 'home', x: 9.2, y: 6.1, maxRoadIndex: 1.0, kind: 'cones', label: 'Pick transport first' },
  { spotId: 'stand', x: 19.6, y: 10.8, maxRoadIndex: 4.0, kind: 'cones', label: 'Talk to Raju first' },
  { spotId: 'crossing', x: 24.8, y: 16.5, maxRoadIndex: 5.25, kind: 'barrier', label: 'Wait at phatak' },
  { spotId: 'chai', x: 21.8, y: 32.8, maxRoadIndex: 10.0, kind: 'cones', label: 'Finish Chai Tapri' },
  { spotId: 'kaka', x: 34.4, y: 39.7, maxRoadIndex: 13.0, kind: 'cow_cones', label: 'Talk to Kaka' },
  { spotId: 'final_turn', x: 45.2, y: 45.0, maxRoadIndex: 15.0, kind: 'cones', label: 'Pick route first' },
];

export function getActivePhaseBlocker(phase: Phase): PhaseBlockerSpec | null {
  const spotId = PHASE_TO_SPOT[phase];
  return PHASE_BLOCKERS.find((b) => b.spotId === spotId) ?? null;
}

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
  kind: 'home' | 'stand' | 'crossing_cabin' | 'tapri' | 'hospital' | 'corner_shop' | 'college' | 'house' | 'wall';
  collides: boolean;
}

/**
 * Buildings & compound walls tightly framing the entire ~56-unit winding S-curve corridor.
 * Every building sits cleanly outside the road centerline while forming a dense Indian neighbourhood.
 */
export const BUILDINGS: readonly BuildingSpec[] = [
  // --- 1. HOME AREA ---
  { id: 'b-home', label: 'HOME', x: 2.2, y: 1.5, w: 3.4, d: 2.7, h: 52, roof: '#FFFFFF', left: '#F6F7F8', right: '#E2E6EA', awning: '#B5472F', kind: 'home', collides: true },
  { id: 'b-h-south', x: 3.0, y: 9.0, w: 3.2, d: 2.5, h: 46, roof: '#C9D2DA', left: '#FFFFFF', right: '#E2E6EA', awning: '#1F7A4D', kind: 'house', collides: true },
  { id: 'b-h-east', x: 9.2, y: 1.5, w: 3.2, d: 2.5, h: 60, roof: '#ECEFF1', left: '#FFFFFF', right: '#D9E0E6', awning: '#B5472F', kind: 'house', collides: true },
  { id: 'b-h-s2', x: 8.6, y: 9.4, w: 3.4, d: 2.6, h: 48, roof: '#B5472F', left: '#F6F7F8', right: '#D9E0E6', awning: '#F4B400', kind: 'corner_shop', collides: true },

  // --- 2. AUTO STAND & BUS STOP ---
  { id: 'b-stand', label: 'AUTO STAND', x: 14.8, y: 3.8, w: 4.0, d: 2.2, h: 30, roof: '#1F7A4D', left: '#F4B400', right: '#C78E00', kind: 'stand', collides: true },
  { id: 'b-stand-s', x: 14.2, y: 12.2, w: 3.2, d: 2.4, h: 44, roof: '#ECEFF1', left: '#FFFFFF', right: '#D9E0E6', awning: '#1F7A4D', kind: 'corner_shop', collides: true },
  { id: 'b-corr-1n', x: 21.8, y: 8.2, w: 3.2, d: 2.6, h: 58, roof: '#B5472F', left: '#FFFFFF', right: '#E2E6EA', awning: '#F4B400', kind: 'house', collides: true },
  { id: 'b-corr-1s', x: 18.2, y: 15.6, w: 3.2, d: 2.4, h: 46, roof: '#ECEFF1', left: '#FFFFFF', right: '#E2E6EA', awning: '#B5472F', kind: 'house', collides: true },

  // --- 3. RAIL CROSSING ---
  { id: 'b-cabin', label: 'CROSSING', x: 29.6, y: 12.5, w: 2.6, d: 2.2, h: 34, roof: '#3B424D', left: '#FFFFFF', right: '#E2E6EA', kind: 'crossing_cabin', collides: true },
  { id: 'b-cross-w', x: 16.6, y: 24.4, w: 2.8, d: 2.2, h: 50, roof: '#C9D2DA', left: '#FFFFFF', right: '#E2E6EA', awning: '#1F7A4D', kind: 'house', collides: true },
  { id: 'b-cross-e', x: 29.0, y: 21.0, w: 3.0, d: 2.6, h: 56, roof: '#B5472F', left: '#FFFFFF', right: '#D9E0E6', awning: '#F4B400', kind: 'corner_shop', collides: true },

  // --- 4. CHAI TAPRI (SHARMA JI) ---
  { id: 'b-chai', label: 'SHARMA CHAI', x: 13.6, y: 27.6, w: 3.2, d: 2.6, h: 32, roof: '#4B5563', left: '#B5472F', right: '#8A3320', awning: '#1F7A4D', kind: 'tapri', collides: true },
  { id: 'b-chai-e', x: 24.4, y: 27.8, w: 3.2, d: 2.6, h: 64, roof: '#ECEFF1', left: '#FFFFFF', right: '#E2E6EA', awning: '#B5472F', kind: 'house', collides: true },
  { id: 'b-corr-2w', x: 15.6, y: 33.6, w: 3.4, d: 2.6, h: 48, roof: '#ECEFF1', left: '#FFFFFF', right: '#D9E0E6', awning: '#F4B400', kind: 'corner_shop', collides: true },
  { id: 'b-corr-2s', x: 22.4, y: 37.8, w: 3.2, d: 2.5, h: 52, roof: '#B5472F', left: '#FFFFFF', right: '#E2E6EA', awning: '#1F7A4D', kind: 'house', collides: true },

  // --- 5. HOSPITAL TURN (KAKA) ---
  { id: 'b-hospital', label: 'CIVIL HOSPITAL', x: 29.8, y: 31.2, w: 4.8, d: 3.4, h: 74, roof: '#F6F7F8', left: '#B5472F', right: '#8A3320', awning: '#1F7A4D', kind: 'hospital', collides: true },
  { id: 'b-hosp-s', x: 29.4, y: 41.8, w: 3.4, d: 2.6, h: 48, roof: '#ECEFF1', left: '#FFFFFF', right: '#D9E0E6', awning: '#F4B400', kind: 'house', collides: true },

  // --- 6. FINAL TURN & CORNER SHOP (between Main Road and Gali Shortcut!) ---
  { id: 'b-corner-fork', label: 'CORNER SHOP', x: 37.2, y: 35.4, w: 3.4, d: 2.6, h: 52, roof: '#F6F7F8', left: '#FFFFFF', right: '#E2E6EA', awning: '#1F7A4D', kind: 'corner_shop', collides: true },
  { id: 'b-gali-island', x: 45.2, y: 41.8, w: 2.8, d: 2.0, h: 42, roof: '#ECEFF1', left: '#FFFFFF', right: '#E2E6EA', awning: '#F4B400', kind: 'corner_shop', collides: true },
  { id: 'b-final-s', x: 38.6, y: 46.2, w: 3.6, d: 2.6, h: 58, roof: '#B5472F', left: '#FFFFFF', right: '#D9E0E6', awning: '#1F7A4D', kind: 'house', collides: true },
  { id: 'b-final-s2', x: 44.4, y: 49.4, w: 3.2, d: 2.6, h: 50, roof: '#ECEFF1', left: '#FFFFFF', right: '#E2E6EA', awning: '#F4B400', kind: 'house', collides: true },

  // --- 7. COLLEGE GATE & EXAM HALL (positioned behind arch so arch + Yadav stay in foreground) ---
  { id: 'b-college-l', label: 'EXAM HALL · 9:30', x: 50.8, y: 41.2, w: 4.8, d: 3.0, h: 86, roof: '#B5472F', left: '#FFFFFF', right: '#D9E0E6', awning: '#1F7A4D', kind: 'college', collides: true },
  { id: 'b-gali-north', x: 47.6, y: 36.2, w: 3.6, d: 2.4, h: 48, roof: '#C9D2DA', left: '#FFFFFF', right: '#E2E6EA', awning: '#B5472F', kind: 'house', collides: true },

  // --- Compound walls lining stretches so street feels enclosed ---
  { id: 'w1', x: 6.0, y: 3.2, w: 2.8, d: 0.5, h: 14, roof: '#E2E6EA', left: '#FFFFFF', right: '#C9D2DA', kind: 'wall', collides: true },
  { id: 'w2', x: 12.6, y: 4.5, w: 1.9, d: 0.5, h: 14, roof: '#E2E6EA', left: '#FFFFFF', right: '#C9D2DA', kind: 'wall', collides: true },
  { id: 'w3', x: 25.2, y: 12.0, w: 2.6, d: 0.5, h: 14, roof: '#B5472F', left: '#CC5D44', right: '#8A3320', kind: 'wall', collides: true },
  { id: 'w4', x: 21.8, y: 30.8, w: 2.2, d: 0.5, h: 14, roof: '#B5472F', left: '#CC5D44', right: '#8A3320', kind: 'wall', collides: true },
  { id: 'w5', x: 34.4, y: 35.8, w: 2.4, d: 0.5, h: 14, roof: '#E2E6EA', left: '#FFFFFF', right: '#C9D2DA', kind: 'wall', collides: true },
  { id: 'w6', x: 48.0, y: 46.8, w: 0.5, d: 2.2, h: 14, roof: '#B5472F', left: '#CC5D44', right: '#8A3320', kind: 'wall', collides: true },
  { id: 'w7', x: 52.2, y: 44.0, w: 0.6, d: 3.2, h: 20, roof: '#B5472F', left: '#CC5D44', right: '#8A3320', kind: 'wall', collides: true },
  { id: 'w8', x: 52.2, y: 52.4, w: 0.6, d: 3.2, h: 20, roof: '#B5472F', left: '#CC5D44', right: '#8A3320', kind: 'wall', collides: true },
];

/** Decorative outer-neighbourhood districts outside the walkable corridor. */
export interface FlavorDistrictSpec {
  id: string;
  kind: 'cricket' | 'mandi' | 'watertank';
  x: number;
  y: number;
  w: number;
  d: number;
}

export const FLAVOR_DISTRICTS: readonly FlavorDistrictSpec[] = [
  { id: 'cricket-maidan', kind: 'cricket', x: 8, y: 32, w: 8, d: 8 },
  { id: 'sabzi-mandi', kind: 'mandi', x: 25, y: 7, w: 6, d: 5 },
  { id: 'water-tank', kind: 'watertank', x: 40, y: 28, w: 5, d: 5 },
];

export const COLLIDERS: readonly IsoCollider[] = BUILDINGS.filter((b) => b.collides).map((b) => ({
  id: b.id,
  x: b.x,
  y: b.y,
  w: b.w,
  d: b.d,
}));

export const INTERACTION_RADIUS = 3.2;

export interface WorldNpcSpec {
  id: 'raju' | 'rohan' | 'sharma' | 'kaka' | 'yadav';
  name: string;
  role: string;
  x: number;
  y: number;
  facing: 1 | -1;
}

export const WORLD_NPCS: readonly WorldNpcSpec[] = [
  { id: 'raju', name: 'Raju', role: 'Auto', x: 17.8, y: 7.4, facing: -1 },
  { id: 'rohan', name: 'Rohan', role: 'Friend', x: 15.6, y: 7.2, facing: 1 },
  { id: 'sharma', name: 'Sharma ji', role: 'Chai', x: 17.2, y: 29.4, facing: 1 },
  { id: 'kaka', name: 'Kaka', role: 'Lost', x: 31.8, y: 36.2, facing: -1 },
  { id: 'yadav', name: 'Guard Yadav', role: 'Gate', x: 52.2, y: 48.2, facing: -1 },
];

export type PropKind =
  | 'neem_tree'
  | 'small_tree'
  | 'pole'
  | 'street_lamp'
  | 'scooter'
  | 'parked_auto'
  | 'cow_resting'
  | 'cow_standing'
  | 'stools'
  | 'kettle_table'
  | 'bench'
  | 'oranges'
  | 'cones'
  | 'barrier_north'
  | 'barrier_south'
  | 'signal_lamp'
  | 'college_arch';

export interface WorldPropSpec {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  color?: string;
}

export const WORLD_PROPS: readonly WorldPropSpec[] = [
  // Blocky iso neem & small trees along the S-curve
  { id: 't1', kind: 'neem_tree', x: 6.4, y: 3.4 },
  { id: 't2', kind: 'small_tree', x: 11.4, y: 8.6 },
  { id: 't3', kind: 'neem_tree', x: 20.6, y: 7.4 },
  { id: 't4', kind: 'small_tree', x: 21.3, y: 17.3 },
  { id: 't5', kind: 'neem_tree', x: 16.0, y: 25.0 },
  { id: 't6', kind: 'neem_tree', x: 22.8, y: 29.8 },
  { id: 't7', kind: 'small_tree', x: 27.6, y: 33.4 },
  { id: 't8', kind: 'small_tree', x: 36.2, y: 43.2 },
  { id: 't9', kind: 'neem_tree', x: 46.8, y: 39.2 },
  { id: 't10', kind: 'neem_tree', x: 50.0, y: 52.8 },
  { id: 't11', kind: 'small_tree', x: 49.4, y: 44.2 },

  // Utility poles (connected with drooping catenary wires)
  { id: 'p1', kind: 'pole', x: 8.4, y: 4.5 },
  { id: 'p2', kind: 'pole', x: 15.0, y: 6.6 },
  { id: 'p3', kind: 'pole', x: 22.6, y: 12.2 },
  { id: 'p4', kind: 'pole', x: 21.2, y: 24.8 },
  { id: 'p5', kind: 'pole', x: 20.8, y: 33.0 },
  { id: 'p6', kind: 'pole', x: 33.6, y: 37.0 },
  { id: 'p7', kind: 'pole', x: 41.2, y: 41.0 },
  { id: 'p8', kind: 'pole', x: 49.2, y: 46.2 },

  // Street lamps
  { id: 'l1', kind: 'street_lamp', x: 12.8, y: 9.2 },
  { id: 'l2', kind: 'street_lamp', x: 25.2, y: 25.8 },
  { id: 'l3', kind: 'street_lamp', x: 36.4, y: 38.6 },
  { id: 'l4', kind: 'street_lamp', x: 47.2, y: 43.8 },

  // Parked vehicles
  { id: 'auto1', kind: 'parked_auto', x: 18.6, y: 6.6 },
  { id: 'auto2', kind: 'parked_auto', x: 19.8, y: 7.4 },
  { id: 'sc1', kind: 'scooter', x: 7.2, y: 4.2, color: '#F4B400' },
  { id: 'sc2', kind: 'scooter', x: 14.8, y: 8.2, color: '#1F7A4D' },
  { id: 'sc3', kind: 'scooter', x: 22.2, y: 15.6, color: '#F4B400' },
  { id: 'sc4', kind: 'scooter', x: 33.0, y: 35.8, color: '#1F7A4D' },
  { id: 'sc5', kind: 'scooter', x: 43.2, y: 40.6, color: '#F4B400' },

  // Cows (resting near Hospital Turn, standing near Home bend)
  { id: 'cow1', kind: 'cow_resting', x: 29.2, y: 38.8 },
  { id: 'cow2', kind: 'cow_standing', x: 12.2, y: 5.2 },

  // Chai tapri furniture + kettle + bench + spilled oranges
  { id: 'kettle1', kind: 'kettle_table', x: 17.0, y: 30.2 },
  { id: 'stool1', kind: 'stools', x: 17.8, y: 31.2 },
  { id: 'bench1', kind: 'bench', x: 16.4, y: 6.4 },
  { id: 'bench2', kind: 'bench', x: 27.6, y: 38.6 },
  { id: 'oranges1', kind: 'oranges', x: 39.2, y: 39.2 },

  // Rail crossing warning signal (spaced cleanly on north-west shoulder before the boom gate)
  { id: 'sig1', kind: 'signal_lamp', x: 22.9, y: 17.0 },

  // College gate twin brick clock tower arch
  { id: 'arch1', kind: 'college_arch', x: 52.8, y: 49.4 },
];

/** Half extents (iso units) of street props that physically block the player. */
const PROP_HALF_EXTENTS: Partial<Record<PropKind, { hx: number; hy: number }>> = {
  neem_tree: { hx: 0.5, hy: 0.45 },
  small_tree: { hx: 0.38, hy: 0.34 },
  pole: { hx: 0.22, hy: 0.22 },
  street_lamp: { hx: 0.2, hy: 0.2 },
  scooter: { hx: 0.5, hy: 0.28 },
  parked_auto: { hx: 0.62, hy: 0.45 },
  cow_resting: { hx: 0.72, hy: 0.48 },
  cow_standing: { hx: 0.55, hy: 0.4 },
  stools: { hx: 0.42, hy: 0.32 },
  kettle_table: { hx: 0.5, hy: 0.35 },
  bench: { hx: 0.62, hy: 0.28 },
  oranges: { hx: 0.32, hy: 0.26 },
  signal_lamp: { hx: 0.18, hy: 0.18 },
};

/**
 * Solid world objects: trees, poles, lamps, parked vehicles, cows, furniture,
 * spilled oranges, the crossing signal and all standing NPCs.
 * Used for player movement only (buildings stay in COLLIDERS).
 */
export const PROP_COLLIDERS: readonly IsoCollider[] = [
  ...WORLD_PROPS.flatMap((p) => {
    const h = PROP_HALF_EXTENTS[p.kind];
    if (!h) return [];
    return [
      {
        id: p.id,
        x: p.x - h.hx,
        y: p.y - h.hy,
        w: h.hx * 2,
        d: h.hy * 2,
      },
    ];
  }),
  ...WORLD_NPCS.map((n) => ({
    id: `npc-${n.id}`,
    x: n.x - 0.3,
    y: n.y - 0.26,
    w: 0.6,
    d: 0.52,
  })),
];

export const WIRE_PAIRS: ReadonlyArray<[string, string]> = [
  ['p1', 'p2'],
  ['p2', 'p3'],
  ['p3', 'p4'],
  ['p4', 'p5'],
  ['p5', 'p6'],
  ['p6', 'p7'],
  ['p7', 'p8'],
];

/** Builds shortest sub-path along MAIN_ROAD between player position and target landmark */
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
