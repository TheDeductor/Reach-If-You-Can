import { describe, expect, it } from 'vitest';
import { CROSSING_JAM_QUEUE } from './LifeLayer';
import {
  BUILDINGS,
  COLLIDERS,
  LANDMARKS,
  MAIN_ROAD,
  PHASE_BLOCKERS,
  PROP_COLLIDERS,
  SHORTCUT_GALI,
  WORLD_NPCS,
  WORLD_PROPS,
  distanceToPolyline,
  isInsideWalkableCorridor,
  roadProgressAlongMain,
} from './layout';
import { collidesAny, polylineLength } from './iso';

describe('2.5D world geometric integrity', () => {
  it('scales the main winding road to 50-90 isometric units', () => {
    const len = polylineLength(MAIN_ROAD);
    expect(len).toBeGreaterThanOrEqual(50);
    expect(len).toBeLessThanOrEqual(90);
  });

  it('keeps every landmark clear of building colliders and inside the corridor', () => {
    for (const lm of LANDMARKS) {
      expect(collidesAny(lm.x, lm.y, 0.35, COLLIDERS), `landmark ${lm.id}`).toBe(false);
      expect(isInsideWalkableCorridor(lm.x, lm.y, false), `corridor ${lm.id}`).toBe(true);
    }
  });

  it('keeps every MAIN_ROAD waypoint clear of building colliders', () => {
    for (let i = 0; i < MAIN_ROAD.length; i += 1) {
      const p = MAIN_ROAD[i]!;
      expect(collidesAny(p.x, p.y, 0.3, COLLIDERS), `road pt ${i} (${p.x},${p.y})`).toBe(false);
    }
  });

  it('places every phase blocker strictly past its own landmark and before the next', () => {
    for (const b of PHASE_BLOCKERS) {
      const lmIdx = LANDMARKS.findIndex((l) => l.id === b.spotId);
      const lm = LANDMARKS[lmIdx]!;
      const next = LANDMARKS[lmIdx + 1]!;
      const lmProg = roadProgressAlongMain(lm.x, lm.y);
      const nextProg = roadProgressAlongMain(next.x, next.y);
      const blockerProg = roadProgressAlongMain(b.x, b.y);
      expect(b.maxRoadIndex, `blocker ${b.spotId} >= lm`).toBeGreaterThan(lmProg);
      expect(b.maxRoadIndex, `blocker ${b.spotId} < next`).toBeLessThan(nextProg);
      expect(blockerProg, `sprite ${b.spotId} near max`).toBeGreaterThan(lmProg);
      expect(blockerProg, `sprite ${b.spotId} < next`).toBeLessThan(nextProg);
    }
  });

  it('keeps every landmark and road waypoint clear of solid prop colliders', () => {
    for (const lm of LANDMARKS) {
      expect(collidesAny(lm.x, lm.y, 0.35, PROP_COLLIDERS), `landmark ${lm.id}`).toBe(false);
    }
    for (let i = 0; i < MAIN_ROAD.length; i += 1) {
      const p = MAIN_ROAD[i]!;
      expect(collidesAny(p.x, p.y, 0.3, PROP_COLLIDERS), `road pt ${i} (${p.x},${p.y})`).toBe(false);
    }
  });

  it('keeps all NPCs outside building colliders', () => {
    for (const npc of WORLD_NPCS) {
      expect(collidesAny(npc.x, npc.y, 0.2, COLLIDERS), `npc ${npc.id}`).toBe(false);
    }
  });

  it('stops the crossing objective and phase blocker strictly before the railway tracks', () => {
    const crossing = LANDMARKS.find((l) => l.id === 'crossing')!;
    const blocker = PHASE_BLOCKERS.find((b) => b.spotId === 'crossing')!;
    expect(roadProgressAlongMain(crossing.x, crossing.y)).toBeLessThan(5.3);
    expect(blocker.maxRoadIndex).toBeLessThan(5.3);
    for (const q of CROSSING_JAM_QUEUE) {
      expect(roadProgressAlongMain(q.x, q.y), `jam queue ${q.id}`).toBeLessThan(5.3);
    }
  });

  it('keeps all buildings and crossing props clear of the railway tracks', () => {
    const track = [
      { x: 19.5, y: 22.8 },
      { x: 33.5, y: 14.8 },
    ];
    for (const b of BUILDINGS) {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.d / 2;
      expect(
        distanceToPolyline(cx, cy, track),
        `building ${b.id} too close to rail track`,
      ).toBeGreaterThanOrEqual(1.8);
    }
    const sig = WORLD_PROPS.find((p) => p.id === 'sig1')!;
    const pole4 = WORLD_PROPS.find((p) => p.id === 'p4')!;
    expect(distanceToPolyline(sig.x, sig.y, track)).toBeGreaterThanOrEqual(2.0);
    expect(distanceToPolyline(pole4.x, pole4.y, track)).toBeGreaterThanOrEqual(2.0);
  });

  it('gates the shortcut gali behind asked_sharma', () => {
    const midGali = SHORTCUT_GALI[2]!;
    expect(isInsideWalkableCorridor(midGali.x, midGali.y, false)).toBe(false);
    expect(isInsideWalkableCorridor(midGali.x, midGali.y, true)).toBe(true);
    expect(WORLD_PROPS.length).toBeGreaterThan(20);
  });
});

