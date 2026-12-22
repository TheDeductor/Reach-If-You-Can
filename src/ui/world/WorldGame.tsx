import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { playAmbientHonk, playSfx, setRainAmbience, unlockAudio } from '../../audio/sfx';
import { getGateStatus } from '../../game/engine';
import { GATE_CLOSE_MINUTES, TransportId, formatTime } from '../../game/state';
import { useGameStore } from '../../store/gameStore';
import { Dialogue } from '../Dialogue';
import { CenterScene } from '../Game';
import { Map } from '../Map';
import {
  IsoPoint,
  isoBoxPolygons,
  isoGroundQuad,
  isoToScreen,
  polylineLength,
  resolveSlideCollision,
  samplePolyline,
  screenDeltaToIso,
} from './iso';
import {
  BUILDINGS,
  COLLIDERS,
  FLAVOR_DISTRICTS,
  INTERACTION_RADIUS,
  LANDMARKS,
  MAIN_ROAD,
  PROP_COLLIDERS,
  SHORTCUT_GALI,
  WIRE_PAIRS,
  WORLD_NPCS,
  WORLD_PROPS,
  buildAutoWalkPath,
  getActivePhaseBlocker,
  getLandmarkByPhase,
  isInsideWalkableCorridor,
  roadProgressAlongMain,
} from './layout';
import type { FlavorDistrictSpec } from './layout';
import {
  ChaiSteam,
  CrossingQueueWarning,
  EventGroundProps,
  RailFootbridge,
  RainPuddles,
  getSkyColors,
} from './LifeLayer';
import {
  BRICK,
  BRICK_LIGHT,
  COOL_DARK,
  GREEN,
  INK,
  MIST,
  OFF,
  SLATE,
  WHITE,
  WOOD,
  YELLOW,
} from './palette';
import {
  IsoBuilding,
  NpcFigure,
  PedestrianSprite,
  PhaseBlocker,
  PlayerSprite,
  StreetProp,
  VehicleSprite,
} from './Sprites';

const PLAYER_RADIUS = 0.42;
const WALK_SCREEN_PX_PER_SEC = 140; // calmer walking pace; do not rush the player
const AUTO_WALK_ISO_PER_SEC = 12; // "Go there" auto-walk, Space skips
const TRAVEL_DURATION_MS = 1200; // fast display-only ride animation, Space skips

/** Building colliders + every solid prop and NPC. */
const ALL_COLLIDERS = [...COLLIDERS, ...PROP_COLLIDERS];

// Fixed railway timetable (seconds; one full cycle = 18 s, train pass = 4 s).
const TRAIN_CYCLE_SEC = 18;
const TRAIN_GATE_CLOSE_AT = 1.5; // boom gates start closing
const TRAIN_ARRIVE_AT = 2.3; // train enters the frame
const TRAIN_CLEAR_AT = 6.3; // train has fully left
const TRAIN_GATE_OPEN_AT = 6.8; // boom gates open again
const TRAIN_START_X = -360;
const TRAIN_TRAVEL_X = 1400;
const TRAIN_HOLD_X = 150; // nose stops just before the road while the player is on the tracks

// Road-progress zone around the railway crossing (MAIN_ROAD index 6 = crossing pad).
const RAIL_ZONE_START = 5.3;
const RAIL_ZONE_END = 6.7;

const RAIL_TRACK_START: IsoPoint = { x: 19.5, y: 22.8 };
const RAIL_TRACK_END: IsoPoint = { x: 33.5, y: 14.8 };

// State of the moving background traffic (auto + two pedestrians).
type AmbientKey = 'auto' | 'ped1' | 'ped2';

interface AmbientActorState {
  t: number; // progress along MAIN_ROAD (0..1)
  dir: 1 | -1;
  speed: number; // progress per second
  isoOffX: number;
  isoOffY: number;
  side: number; // current sideways screen shift
  sideTarget: number;
  sideShift: number; // sideways shift used to squeeze past the player
  blockedSince: number; // ms timestamp, 0 when not blocked
  nextMsgAt: number;
  msg: number;
  radius: number; // screen px distance at which the actor stops for the player
}

function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable === true;
}

function buildRoadPathD(points: readonly IsoPoint[]): string {
  return points
    .map((p, idx) => {
      const sp = isoToScreen(p.x, p.y);
      return `${idx === 0 ? 'M' : 'L'} ${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`;
    })
    .join(' ');
}

function sortDepthChildren(container: SVGGElement | null) {
  if (!container) return;
  const nodes = Array.from(container.children) as SVGElement[];
  nodes.sort((a, b) => {
    const da = Number(a.dataset.depth ?? '0');
    const db = Number(b.dataset.depth ?? '0');
    return da - db;
  });
  for (const node of nodes) {
    container.appendChild(node);
  }
}

interface TravelState {
  path: IsoPoint[];
  total: number;
  startTime: number;
  startMinutes: number;
  endMinutes: number;
  vehicle: TransportId;
}

function hudDeltaClass(delta: number | undefined): string {
  if (!delta) return '';
  return delta > 0 ? 'flash-gain flash-on-white' : 'flash-loss flash-on-white';
}

/** One row of 10 pips for the HUD Energy / Battery readouts. */
function PipRow({
  label,
  value,
  tone,
  flashClass,
  flashKey,
}: {
  label: string;
  value: number;
  tone: string;
  flashClass?: string;
  flashKey?: string;
}) {
  const filled = Math.round(Math.max(0, Math.min(100, value)) / 10);
  return (
    <div
      key={flashKey}
      className={`flex items-center gap-1.5 rounded px-1 -mx-1 py-0.5 ${flashClass ?? ''}`}
      role="group"
      aria-label={`${label} ${value}%`}
    >
      <span className="w-[40px] text-[8.5px] font-bold uppercase tracking-wide text-ink/60 leading-none">
        {label}
      </span>
      <span className="flex gap-[2px]" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={`h-[9px] w-[5px] rounded-[1.5px] border border-ink/70 ${
              i < filled ? tone : 'bg-[#ECEFF1]'
            }`}
          />
        ))}
      </span>
      <span className="ml-auto text-[10px] font-extrabold leading-none tabular-nums">{value}%</span>
    </div>
  );
}

/** Decorative outer-neighbourhood vignette: cricket maidan, sabzi mandi, water tank. */
function FlavorDistrict({ district }: { district: FlavorDistrictSpec }) {
  const { kind, x, y, w, d } = district;
  const base = isoGroundQuad(x, y, w, d);
  if (kind === 'cricket') {
    const pitch = isoGroundQuad(x + w * 0.34, y + d * 0.18, w * 0.22, d * 0.64);
    const sA = isoToScreen(x + w * 0.45, y + d * 0.2);
    const sB = isoToScreen(x + w * 0.45, y + d * 0.74);
    const stumps = (p: { x: number; y: number }, key: string) => (
      <g key={key} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`}>
        <line x1="-5" y1="0" x2="-5" y2="-12" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="0" y1="0" x2="0" y2="-12" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="5" y1="0" x2="5" y2="-12" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
    return (
      <g>
        <polygon points={base} fill="#D5E3CE" stroke={COOL_DARK} strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points={pitch} fill={MIST} stroke={COOL_DARK} strokeWidth="1.2" />
        {stumps(sA, 'a')}
        {stumps(sB, 'b')}
      </g>
    );
  }
  if (kind === 'mandi') {
    const stalls: ReadonlyArray<{ cx: number; cy: number; color: string }> = [
      { cx: x + 1.4, cy: y + 1.5, color: YELLOW },
      { cx: x + 3.0, cy: y + d - 1.4, color: GREEN },
      { cx: x + w - 1.3, cy: y + 2.0, color: BRICK },
    ];
    return (
      <g>
        <polygon points={base} fill={MIST} stroke={COOL_DARK} strokeWidth="1.6" strokeLinejoin="round" />
        {stalls.map((s, i) => {
          const sp = isoToScreen(s.cx, s.cy);
          return (
            <g key={i} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
              <ellipse rx="16" ry="7" fill={COOL_DARK} opacity="0.45" />
              <rect x="-12" y="-12" width="24" height="9" rx="2" fill={s.color} stroke={INK} strokeWidth="1.4" />
              <rect x="-10" y="-3" width="20" height="10" fill={WHITE} stroke={INK} strokeWidth="1.2" />
              <rect x="-8" y="3" width="7" height="5" rx="1" fill={WOOD} stroke={INK} strokeWidth="0.9" />
              <rect x="1" y="3" width="7" height="5" rx="1" fill={WOOD} stroke={INK} strokeWidth="0.9" />
            </g>
          );
        })}
      </g>
    );
  }
  const sp = isoToScreen(x + w / 2, y + d / 2);
  return (
    <g>
      <polygon points={base} fill={MIST} stroke={COOL_DARK} strokeWidth="1.6" strokeLinejoin="round" />
      <g transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="20" ry="9" fill={COOL_DARK} opacity="0.5" />
        <line x1="-11" y1="0" x2="-11" y2="-18" stroke={SLATE} strokeWidth="3" />
        <line x1="11" y1="0" x2="11" y2="-18" stroke={SLATE} strokeWidth="3" />
        <line x1="0" y1="2" x2="0" y2="-18" stroke={SLATE} strokeWidth="3" />
        <rect x="-16" y="-36" width="32" height="20" rx="4" fill={OFF} stroke={INK} strokeWidth="1.8" />
        <ellipse cx="0" cy="-36" rx="16" ry="5.5" fill={WHITE} stroke={INK} strokeWidth="1.8" />
        <line x1="-15" y1="-30" x2="15" y2="-30" stroke={COOL_DARK} strokeWidth="1.5" />
        <line x1="-15" y1="-24" x2="15" y2="-24" stroke={COOL_DARK} strokeWidth="1.5" />
        <path
          d="M 0 -41 L 0 -47 M 0 -47 L -4 -44 M 0 -47 L 4 -44"
          fill="none"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** White zebra-crossing bars painted across the road at a given angle. */
function ZebraCrossing({ x, y, angle }: { x: number; y: number; angle: number }) {
  const p = isoToScreen(x, y);
  return (
    <g transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) rotate(${angle})`} pointerEvents="none">
      {[-26, -13, 0, 13, 26].map((off) => (
        <rect
          key={off}
          x="-17"
          y={off - 3.5}
          width="34"
          height="7"
          rx="1.5"
          fill={WHITE}
          stroke={INK}
          strokeWidth="0.9"
          opacity="0.95"
        />
      ))}
    </g>
  );
}

/** Straight steel railway: ballast bed, wooden sleepers and twin rails. */
function RailTrack() {
  const a = isoToScreen(RAIL_TRACK_START.x, RAIL_TRACK_START.y);
  const b = isoToScreen(RAIL_TRACK_END.x, RAIL_TRACK_END.y);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const ext = 560;
  const a2 = { x: a.x - ux * ext, y: a.y - uy * ext };
  const b2 = { x: b.x + ux * ext, y: b.y + uy * ext };
  const total = len + ext * 2;
  const sleepers: { x: number; y: number }[] = [];
  for (let d = 0; d <= total; d += 19) {
    sleepers.push({ x: a2.x + ux * d, y: a2.y + uy * d });
  }
  const rail = (off: number) => ({
    x1: a2.x + nx * off,
    y1: a2.y + ny * off,
    x2: b2.x + nx * off,
    y2: b2.y + ny * off,
  });
  return (
    <g pointerEvents="none">
      <line x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y} stroke="#8E9AA6" strokeWidth="42" opacity="0.5" />
      <line x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y} stroke="#C9D2DA" strokeWidth="36" />
      {sleepers.map((s, i) => (
        <line
          key={i}
          x1={s.x - nx * 16}
          y1={s.y - ny * 16}
          x2={s.x + nx * 16}
          y2={s.y + ny * 16}
          stroke="#5A4638"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      ))}
      {[-8, 8].map((off) => (
        <g key={off}>
          <line {...rail(off)} stroke="#2F3640" strokeWidth="4.2" />
          <line {...rail(off - 0.9)} stroke="#C9D2DA" strokeWidth="1.1" />
        </g>
      ))}
    </g>
  );
}

/** Two striped boom gates across the road. They close when a train is due. */
function RailGate({ closed }: { closed: boolean }) {
  const c = isoToScreen(26, 19);
  const pPrev = isoToScreen(24, 15);
  const pNext = isoToScreen(24.5, 23);
  const tx = pNext.x - pPrev.x;
  const ty = pNext.y - pPrev.y;
  const tl = Math.hypot(tx, ty);
  const ux = tx / tl;
  const uy = ty / tl;
  const nx = -uy;
  const ny = ux;
  // Place the two booms on either side of the crossing pad, not over it.
  const armA = { x: c.x - ux * 74 + nx * 46, y: c.y - uy * 74 + ny * 46 };
  const armB = { x: c.x + ux * 74 - nx * 46, y: c.y + uy * 74 - ny * 46 };
  const closedA = (Math.atan2(-ny, -nx) * 180) / Math.PI;
  const closedB = (Math.atan2(ny, nx) * 180) / Math.PI;
  const arm = (key: string, p: { x: number; y: number }, closedAngle: number) => (
    <g key={key} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`}>
      <ellipse cx="0" cy="1" rx="7" ry="3.2" fill={INK} opacity="0.3" />
      <rect x="-4" y="-31" width="8" height="33" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
      <circle cx="0" cy="-34" r="3.4" fill={BRICK} stroke={INK} strokeWidth="1.2" />
      <g transform={`rotate(${(closed ? closedAngle : -90).toFixed(1)})`}>
        <rect x="0" y="-4" width="96" height="8" rx="2" fill={WHITE} stroke={INK} strokeWidth="1.6" />
        {[12, 32, 52, 72].map((off) => (
          <line key={off} x1={off} y1="-4" x2={off + 9} y2="4" stroke={BRICK} strokeWidth="6" />
        ))}
        <circle cx="96" cy="0" r="4" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      </g>
    </g>
  );
  return (
    <g pointerEvents="none">
      {arm('a', armA, closedA)}
      {arm('b', armB, closedB)}
    </g>
  );
}

export function WorldGame() {
  const state = useGameStore((s) => s.state);
  const lastDelta = useGameStore((s) => s.lastDelta);
  const phoneOpen = useGameStore((s) => s.phoneOpen);
  const setPhoneOpen = useGameStore((s) => s.setPhoneOpen);
  const useItem = useGameStore((s) => s.useItem);
  const resetGame = useGameStore((s) => s.resetGame);
  const actionLock = useGameStore((s) => s.actionLock);

  const activeLandmark = getLandmarkByPhase(state.phase);
  const activeBlocker = getActivePhaseBlocker(state.phase);
  const knowsShortcut = state.memory.includes('asked_sharma');
  const rained = state.eventId === 'sudden_rain';
  const waitedOutRain = state.log.some((l) =>
    l.text.includes('Took shelter from the sudden rain'),
  );
  const showActiveRain = rained && !waitedOutRain;
  const crossingJam = state.eventId === 'crossing_jam';
  const tookFootbridge = state.log.some((l) => l.text.toLowerCase().includes('footbridge'));
  const showEventGroundProps = state.phase === 'event' && state.eventId !== null;
  const showRailFootbridge = state.eventId === 'rail_crossing';
  const gateStatus = state.phase === 'gate' ? getGateStatus(state) : null;
  const gateVisualState: 'closed' | 'open' | 'locked' =
    gateStatus === 'on_time' || gateStatus === 'kaka_saves'
      ? 'open'
      : gateStatus === 'plea_rejected' || gateStatus === 'too_late'
        ? 'locked'
        : 'closed';
  const deltaSeq = lastDelta?.seq ?? 0;

  const [popupOpen, setPopupOpen] = useState(false);
  const [nearObjective, setNearObjective] = useState(true);
  const [isAutoWalking, setIsAutoWalking] = useState(false);
  const [travelVehicle, setTravelVehicle] = useState<TransportId | null>(null);
  const [displayMinutes, setDisplayMinutes] = useState<number>(state.minutes);
  const [showRestToast, setShowRestToast] = useState(false);
  const prevForcedRestRef = useRef(state.forcedRestOccurred);
  const prevTrainPassingRef = useRef(false);
  const prevPopupOpenRef = useRef(false);

  // Keep rain ambience synced with active pouring rain (stops on shelter / exit / unmount).
  useEffect(() => {
    setRainAmbience(showActiveRain);
    return () => setRainAmbience(false);
  }, [showActiveRain]);

  // Subtle paper ticket sound when opening or closing the interaction modal.
  useEffect(() => {
    if (prevPopupOpenRef.current !== popupOpen) {
      prevPopupOpenRef.current = popupOpen;
      playSfx(popupOpen ? 'popup_open' : 'popup_close');
    }
  }, [popupOpen]);

  // Unlock Web Audio on first user interaction anywhere in the 2.5D viewport.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!prevForcedRestRef.current && state.forcedRestOccurred) {
      setShowRestToast(true);
    }
    if (!state.forcedRestOccurred) {
      setShowRestToast(false);
    }
    prevForcedRestRef.current = state.forcedRestOccurred;
  }, [state.forcedRestOccurred]);

  // Refs updated at 60 FPS inside rAF — zero React re-renders per frame
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<SVGGElement | null>(null);
  const depthLayerRef = useRef<SVGGElement | null>(null);
  const playerRef = useRef<SVGGElement | null>(null);
  const playerFlipRef = useRef<SVGGElement | null>(null);
  const travelVehicleRef = useRef<SVGGElement | null>(null);
  const travelFlipRef = useRef<SVGGElement | null>(null);
  const ambientAutoRef = useRef<SVGGElement | null>(null);
  const ambientPed1Ref = useRef<SVGGElement | null>(null);
  const ambientPed2Ref = useRef<SVGGElement | null>(null);
  const ambientAutoBubbleRef = useRef<SVGGElement | null>(null);
  const ambientPed1BubbleRef = useRef<SVGGElement | null>(null);
  const ambientPed2BubbleRef = useRef<SVGGElement | null>(null);
  const ambientAutoTextRef = useRef<SVGTextElement | null>(null);
  const ambientPed1TextRef = useRef<SVGTextElement | null>(null);
  const ambientPed2TextRef = useRef<SVGTextElement | null>(null);
  const ambientStateRef = useRef<Record<AmbientKey, AmbientActorState>>({
    auto: {
      t: 0.18,
      dir: 1,
      speed: 0.03,
      isoOffX: 0.85,
      isoOffY: -0.65,
      side: 0,
      sideTarget: 0,
      sideShift: 52,
      blockedSince: 0,
      nextMsgAt: 0,
      msg: 0,
      radius: 42,
    },
    ped1: {
      t: 0.25,
      dir: 1,
      speed: 0.016,
      isoOffX: -1.1,
      isoOffY: 0.9,
      side: 0,
      sideTarget: 0,
      sideShift: 30,
      blockedSince: 0,
      nextMsgAt: 0,
      msg: 0,
      radius: 26,
    },
    ped2: {
      t: 0.75,
      dir: -1,
      speed: 0.014,
      isoOffX: 1.0,
      isoOffY: 0.8,
      side: 0,
      sideTarget: 0,
      sideShift: 28,
      blockedSince: 0,
      nextMsgAt: 0,
      msg: 0,
      radius: 24,
    },
  });
  const ambientPosRef = useRef<Record<AmbientKey, { x: number; y: number }>>({
    auto: { x: 0, y: 0 },
    ped1: { x: 0, y: 0 },
    ped2: { x: 0, y: 0 },
  });
  // Railway: fixed timetable clock, boom gate state and train DOM refs.
  const [railClosed, setRailClosed] = useState(false);
  const railClosedRef = useRef(false);
  const trainClockRef = useRef(8.5);
  const trainRef = useRef<SVGGElement | null>(null);
  const trainMoveRef = useRef<SVGGElement | null>(null);
  const trainHornRef = useRef<SVGGElement | null>(null);

  const initialSpot = getLandmarkByPhase(state.phase);
  const playerPosRef = useRef<IsoPoint>({ x: initialSpot.x, y: initialSpot.y });
  const cameraPosRef = useRef(isoToScreen(initialSpot.x, initialSpot.y));
  const facingRef = useRef<1 | -1>(1);
  const lastDepthBucketRef = useRef(-999);
  const keysRef = useRef<Set<string>>(new Set());
  const autoWalkRef = useRef<{ path: IsoPoint[]; dist: number; total: number } | null>(null);
  const travelRef = useRef<TravelState | null>(null);
  const lastClockShownRef = useRef<number>(state.minutes);

  const nearRef = useRef(true);
  const popupOpenRef = useRef(false);
  const phoneOpenRef = useRef(false);
  const activeLandmarkRef = useRef(activeLandmark);
  const activeBlockerRef = useRef(activeBlocker);
  const knowsShortcutRef = useRef(knowsShortcut);

  popupOpenRef.current = popupOpen;
  phoneOpenRef.current = phoneOpen;
  activeLandmarkRef.current = activeLandmark;
  activeBlockerRef.current = activeBlocker;
  knowsShortcutRef.current = knowsShortcut;

  // Detect phase transitions for 1.5s display-only vehicle travel animation
  // Re-sort the depth layer before paint when the phase or event changes.
  useLayoutEffect(() => {
    sortDepthChildren(depthLayerRef.current);
  }, [state.phase, state.eventId]);

  const prevPhaseRef = useRef(state.phase);
  const prevMinutesRef = useRef(state.minutes);
  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    const prevMinutes = prevMinutesRef.current;
    prevPhaseRef.current = state.phase;
    prevMinutesRef.current = state.minutes;

    if (prevPhase === state.phase) {
      if (!travelRef.current) {
        setDisplayMinutes(state.minutes);
      }
      return;
    }

    setPopupOpen(false);
    keysRef.current.clear();
    autoWalkRef.current = null;
    setIsAutoWalking(false);

    const isTransportTravel =
      (prevPhase === 'transport' || prevPhase === 'bargain') && state.phase === 'event';
    const isLastLegTravel = prevPhase === 'lastLeg' && state.phase === 'gate';

    if (isTransportTravel || isLastLegTravel) {
      const targetSpot = getLandmarkByPhase(state.phase);
      const lastLog = state.log[state.log.length - 1]?.text.toLowerCase() ?? '';
      const tookShortcut = isLastLegTravel && lastLog.includes('shortcut');
      const path = tookShortcut
        ? [...SHORTCUT_GALI]
        : buildAutoWalkPath(playerPosRef.current, targetSpot);

      const vehicle: TransportId = isLastLegTravel ? 'walk' : state.transport ?? 'walk';
      travelRef.current = {
        path,
        total: polylineLength(path),
        startTime: performance.now(),
        startMinutes: prevMinutes,
        endMinutes: state.minutes,
        vehicle,
      };
      setTravelVehicle(vehicle);
      lastClockShownRef.current = prevMinutes;
      setDisplayMinutes(prevMinutes);
    } else {
      setDisplayMinutes(state.minutes);
      // After resolving the event, chai or Kaka beat, walk automatically to the next stop.
      const autoNextPhase =
        (prevPhase === 'event' && state.phase === 'chai') ||
        (prevPhase === 'chai' && state.phase === 'kaka') ||
        (prevPhase === 'kaka' && state.phase === 'lastLeg');
      if (autoNextPhase) {
        const targetSpot = getLandmarkByPhase(state.phase);
        const path = buildAutoWalkPath(playerPosRef.current, targetSpot);
        const total = polylineLength(path);
        if (total >= 1.0) {
          autoWalkRef.current = { path, dist: 0, total };
          setIsAutoWalking(true);
        } else {
          setPopupOpen(true);
        }
      }
    }
  }, [state.phase, state.minutes, state.transport, state.log]);

  // Precomputed static SVG geometry for the scaled ~56-unit S-curve map.
  // The ground plane is far larger than the walkable area so its edges never
  // show up as a floating diamond behind the camera.
  const groundPoly = useMemo(() => isoGroundQuad(-70, -70, 200, 200), []);
  const groundPatches = useMemo(() => {
    const patches: ReadonlyArray<{
      x: number;
      y: number;
      rx: number;
      ry: number;
      fill: string;
      opacity: number;
    }> = [
      // Greens / parks outside the corridor
      { x: -14, y: 4, rx: 210, ry: 104, fill: '#D9E5D0', opacity: 0.6 },
      { x: 6, y: -14, rx: 230, ry: 112, fill: '#DCE7D4', opacity: 0.55 },
      { x: 20, y: -9, rx: 150, ry: 74, fill: '#D2DFC8', opacity: 0.5 },
      { x: -8, y: 18, rx: 170, ry: 84, fill: '#DEE9D6', opacity: 0.5 },
      { x: 4, y: 26, rx: 150, ry: 72, fill: '#D9E5D0', opacity: 0.45 },
      { x: 10, y: 21, rx: 90, ry: 44, fill: '#CCD9C2', opacity: 0.45 },
      { x: 34, y: 24, rx: 160, ry: 78, fill: '#DCE7D4', opacity: 0.45 },
      { x: 38, y: 22, rx: 84, ry: 40, fill: '#CFDCC6', opacity: 0.4 },
      { x: 12, y: 44, rx: 180, ry: 88, fill: '#D9E5D0', opacity: 0.5 },
      { x: 44, y: 60, rx: 220, ry: 108, fill: '#DCE7D4', opacity: 0.55 },
      { x: 62, y: 44, rx: 200, ry: 98, fill: '#D9E5D0', opacity: 0.55 },
      { x: 64, y: 60, rx: 150, ry: 74, fill: '#CFDCC6', opacity: 0.45 },
      { x: 36, y: 64, rx: 150, ry: 72, fill: '#DEE9D6', opacity: 0.45 },
      // Cool pale-gray plaza / sidewalk patches
      { x: 16, y: 2, rx: 190, ry: 92, fill: '#ECEFF1', opacity: 0.55 },
      { x: -2, y: 30, rx: 170, ry: 82, fill: '#ECEFF1', opacity: 0.5 },
      { x: 30, y: 46, rx: 200, ry: 96, fill: '#E8ECEF', opacity: 0.55 },
      { x: 56, y: 34, rx: 170, ry: 82, fill: '#ECEFF1', opacity: 0.5 },
      { x: 70, y: 52, rx: 160, ry: 78, fill: '#E8ECEF', opacity: 0.45 },
    ];
    return patches.map((p, idx) => {
      const sp = isoToScreen(p.x, p.y);
      return { ...p, id: `gp-${idx}`, cx: sp.x, cy: sp.y };
    });
  }, []);
  const groundTufts = useMemo(() => {
    const spots: ReadonlyArray<{ x: number; y: number; s: number }> = [
      { x: -6, y: 4, s: 1 },
      { x: -2, y: -6, s: 0.8 },
      { x: 4, y: -10, s: 1.1 },
      { x: 12, y: -6, s: 0.9 },
      { x: 22, y: 0, s: 1 },
      { x: -8, y: 12, s: 1.1 },
      { x: 2, y: 14, s: 0.8 },
      { x: 10, y: 19, s: 1 },
      { x: 33, y: 24, s: 0.9 },
      { x: 38, y: 21, s: 1.1 },
      { x: 12, y: 42, s: 1 },
      { x: 16, y: 46, s: 0.85 },
      { x: 34, y: 56, s: 1 },
      { x: 44, y: 60, s: 0.9 },
      { x: 54, y: 56, s: 1.1 },
      { x: 62, y: 44, s: 1 },
      { x: 64, y: 58, s: 0.85 },
      { x: 58, y: 64, s: 1 },
      { x: 68, y: 52, s: 0.9 },
      { x: -12, y: 8, s: 0.9 },
    ];
    return spots.map((t, idx) => {
      const sp = isoToScreen(t.x, t.y);
      return { id: `gt-${idx}`, x: sp.x, y: sp.y, s: t.s };
    });
  }, []);
  const mainRoadD = useMemo(() => buildRoadPathD(MAIN_ROAD), []);
  const shortcutD = useMemo(() => buildRoadPathD(SHORTCUT_GALI), []);
  const buildingPolys = useMemo(
    () =>
      BUILDINGS.map((b) => ({
        building: b,
        poly: isoBoxPolygons(b.x, b.y, b.w, b.d, b.h),
      })),
    [],
  );

  // Overhead catenary wire curves between utility poles
  const wirePaths = useMemo(() => {
    return WIRE_PAIRS.map(([idA, idB]) => {
      const pa = WORLD_PROPS.find((p) => p.id === idA);
      const pb = WORLD_PROPS.find((p) => p.id === idB);
      if (!pa || !pb) return null;
      const sa = isoToScreen(pa.x, pa.y);
      const sb = isoToScreen(pb.x, pb.y);
      const mx = (sa.x + sb.x) / 2;
      const my = (sa.y + sb.y) / 2 - 58;
      return `M ${sa.x.toFixed(1)} ${(sa.y - 72).toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${sb.x.toFixed(1)} ${(sb.y - 72).toFixed(1)}`;
    }).filter((d): d is string => d !== null);
  }, []);

  // Keyboard listeners with strict typing guard + Space to skip travel
  useEffect(() => {
    const finishTravelNow = () => {
      const tr = travelRef.current;
      if (!tr) return;
      const endPt = tr.path[tr.path.length - 1] ?? playerPosRef.current;
      playerPosRef.current = endPt;
      travelRef.current = null;
      setTravelVehicle(null);
      setDisplayMinutes(tr.endMinutes);
      lastClockShownRef.current = tr.endMinutes;
      setPopupOpen(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(document.activeElement)) {
        return;
      }

      const key = e.key.toLowerCase();

      // Skip travel animation on Space
      if (travelRef.current) {
        if (key === ' ') {
          finishTravelNow();
        }
        e.preventDefault();
        return;
      }

      // Skip "Go there" auto-walk on Space too
      if (autoWalkRef.current && key === ' ') {
        const auto = autoWalkRef.current;
        autoWalkRef.current = null;
        playerPosRef.current = auto.path[auto.path.length - 1] ?? playerPosRef.current;
        setIsAutoWalking(false);
        setPopupOpen(true);
        e.preventDefault();
        return;
      }

      if (key === 'escape') {
        if (popupOpenRef.current) {
          setPopupOpen(false);
          e.preventDefault();
        }
        return;
      }

      if (key === 'e' && !phoneOpenRef.current) {
        if (!popupOpenRef.current && nearRef.current) {
          setPopupOpen(true);
          keysRef.current.clear();
          e.preventDefault();
        }
        return;
      }

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key);
        autoWalkRef.current = null;
        setIsAutoWalking(false);
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main 60 FPS rAF loop (zero React re-renders per frame)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const applyActorDom = (el: SVGGElement | null, flipEl: SVGGElement | null, p: IsoPoint, moving: boolean) => {
      const sp = isoToScreen(p.x, p.y);
      if (el) {
        el.setAttribute('transform', `translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`);
        el.dataset.depth = (p.x + p.y).toFixed(2);
        el.classList.toggle('iso-walking', moving);
      }
      if (flipEl) {
        flipEl.setAttribute('transform', `scale(${facingRef.current}, 1)`);
      }

      const bucket = Math.floor((p.x + p.y) * 2);
      if (bucket !== lastDepthBucketRef.current) {
        lastDepthBucketRef.current = bucket;
        sortDepthChildren(depthLayerRef.current);
      }
    };

    const AMBIENT_MSG: Record<AmbientKey, readonly string[]> = {
      auto: ['HONK! HONK!', 'Hatt ja bhai!', 'Side de na!'],
      ped1: ['Side do yaar!', 'Excuse me!', 'Aage jaana hai!'],
      ped2: ['Zara hatna!', 'Arre sunte ho!', 'Gali do bhai!'],
    };

    // Moving background traffic: advance along the road. If the player stands in
    // the way, the actor stops, honks or abuses, then squeezes around the player.
    const stepAmbient = (key: AmbientKey, nowMs: number, dt: number) => {
      const st = ambientStateRef.current[key];
      const el = key === 'auto' ? ambientAutoRef.current : key === 'ped1' ? ambientPed1Ref.current : ambientPed2Ref.current;
      const bubble =
        key === 'auto'
          ? ambientAutoBubbleRef.current
          : key === 'ped1'
            ? ambientPed1BubbleRef.current
            : ambientPed2BubbleRef.current;
      const textEl =
        key === 'auto'
          ? ambientAutoTextRef.current
          : key === 'ped1'
            ? ambientPed1TextRef.current
            : ambientPed2TextRef.current;
      const base = samplePolyline(MAIN_ROAD, st.t);
      const sp = isoToScreen(base.x + st.isoOffX, base.y + st.isoOffY);
      st.side += (st.sideTarget - st.side) * Math.min(1, dt * 7);
      const x = sp.x + st.side;
      const y = sp.y;
      ambientPosRef.current[key] = { x, y };
      const ps = isoToScreen(playerPosRef.current.x, playerPosRef.current.y);
      const gap = Math.hypot(ps.x - x, ps.y - y);
      const blocked = gap < st.radius;
      if (blocked) {
        if (st.blockedSince === 0) {
          st.blockedSince = nowMs;
          st.nextMsgAt = nowMs;
        }
        if (bubble) bubble.style.display = '';
        if (textEl && nowMs >= st.nextMsgAt) {
          const list = AMBIENT_MSG[key];
          textEl.textContent = list[st.msg % list.length]!;
          st.msg += 1;
          st.nextMsgAt = nowMs + 1000;
          if (key === 'auto') playAmbientHonk();
        }
        // Wait and complain first, then squeeze around the player.
        if (nowMs - st.blockedSince > 1700 && st.sideTarget === 0) {
          const away = ps.x >= x ? -1 : 1;
          st.sideTarget = away * st.sideShift;
        }
      } else {
        if (bubble) bubble.style.display = 'none';
        if (gap > 170) {
          st.blockedSince = 0;
          st.sideTarget = 0;
        }
        st.t = (st.t + st.dir * st.speed * dt + 1) % 1;
      }
      if (el) {
        el.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
        el.dataset.depth = (base.x + base.y + (key === 'auto' ? 0.2 : key === 'ped1' ? 0.1 : 0.3)).toFixed(2);
      }
    };

    // True when the player candidate position does not overlap a traffic actor.
    const actorClear = (p: IsoPoint): boolean => {
      const s = isoToScreen(p.x, p.y);
      const a = ambientPosRef.current;
      return (
        Math.hypot(s.x - a.auto.x, s.y - a.auto.y) > 40 &&
        Math.hypot(s.x - a.ped1.x, s.y - a.ped1.y) > 24 &&
        Math.hypot(s.x - a.ped2.x, s.y - a.ped2.y) > 24
      );
    };

    // Closed boom gates: block entering the rail zone from either side, but let a
    // player who is already on the tracks walk off them.
    const railBlockedMove = (from: IsoPoint, to: IsoPoint): boolean => {
      if (!railClosedRef.current) return false;
      const p0 = roadProgressAlongMain(from.x, from.y);
      const p1 = roadProgressAlongMain(to.x, to.y);
      const wasInside = p0 >= RAIL_ZONE_START && p0 <= RAIL_ZONE_END;
      const willInside = p1 >= RAIL_ZONE_START && p1 <= RAIL_ZONE_END;
      return !wasInside && willInside;
    };

    sortDepthChildren(depthLayerRef.current);
    applyActorDom(playerRef.current, playerFlipRef.current, playerPosRef.current, false);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Ambient auto & pedestrians along the road (solid: they stop for the player)
      stepAmbient('auto', now, dt);
      stepAmbient('ped1', now, dt);
      stepAmbient('ped2', now, dt);

      // Fixed-timetable railway crossing (one cycle = 18 s, pass = 4 s)
      const playerProgNow = roadProgressAlongMain(playerPosRef.current.x, playerPosRef.current.y);
      const playerOnTracks = playerProgNow >= RAIL_ZONE_START && playerProgNow <= RAIL_ZONE_END;
      const clockBefore = trainClockRef.current;
      const inPassWindow = clockBefore >= TRAIN_ARRIVE_AT && clockBefore < TRAIN_CLEAR_AT;
      // Hold the timetable and the closed gate while the player stands on the tracks.
      const trainClock = inPassWindow && playerOnTracks ? clockBefore : (clockBefore + dt) % TRAIN_CYCLE_SEC;
      trainClockRef.current = trainClock;
      const gateClosed = trainClock >= TRAIN_GATE_CLOSE_AT && trainClock < TRAIN_GATE_OPEN_AT;
      if (gateClosed !== railClosedRef.current) {
        railClosedRef.current = gateClosed;
        setRailClosed(gateClosed);
        if (gateClosed) playSfx('crossing_bell', 0.55);
      }
      const trainPassing = trainClock >= TRAIN_ARRIVE_AT && trainClock < TRAIN_CLEAR_AT;
      if (trainPassing && !prevTrainPassingRef.current) {
        playSfx('train_horn', 0.45);
      }
      prevTrainPassingRef.current = trainPassing;
      const trainWaiting = trainPassing && playerOnTracks;
      if (trainRef.current) {
        if (trainPassing) {
          trainRef.current.style.display = '';
          const rawT = Math.min(1, Math.max(0, (trainClock - TRAIN_ARRIVE_AT) / (TRAIN_CLEAR_AT - TRAIN_ARRIVE_AT)));
          const rawX = TRAIN_START_X + rawT * TRAIN_TRAVEL_X;
          const x = trainWaiting ? Math.min(rawX, TRAIN_HOLD_X) : rawX;
          trainMoveRef.current?.setAttribute('transform', `translate(${x.toFixed(1)}, 0)`);
        } else {
          trainRef.current.style.display = 'none';
        }
      }
      if (trainHornRef.current) {
        trainHornRef.current.style.display = trainWaiting ? '' : 'none';
      }

      let moving = false;
      const tr = travelRef.current;

      if (tr) {
        const rawT = Math.min(1, (now - tr.startTime) / TRAVEL_DURATION_MS);
        const easedT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
        const prevPt = playerPosRef.current;
        const nextPt = samplePolyline(tr.path, easedT);
        const screenDx = (nextPt.x - prevPt.x - (nextPt.y - prevPt.y)) * 32;
        if (Math.abs(screenDx) > 0.2) {
          facingRef.current = screenDx >= 0 ? 1 : -1;
        }
        playerPosRef.current = nextPt;
        applyActorDom(travelVehicleRef.current, travelFlipRef.current, nextPt, true);

        const rolledMin = Math.round(tr.startMinutes + (tr.endMinutes - tr.startMinutes) * rawT);
        if (rolledMin !== lastClockShownRef.current) {
          lastClockShownRef.current = rolledMin;
          setDisplayMinutes(rolledMin);
        }

        if (rawT >= 1) {
          travelRef.current = null;
          setTravelVehicle(null);
          setDisplayMinutes(tr.endMinutes);
          lastClockShownRef.current = tr.endMinutes;
          applyActorDom(playerRef.current, playerFlipRef.current, nextPt, false);
          setPopupOpen(true);
        }
      } else if (!popupOpenRef.current && !phoneOpenRef.current) {
        const auto = autoWalkRef.current;
        if (auto) {
          moving = true;
          const prevPt = playerPosRef.current;
          const candidateDist = auto.dist + AUTO_WALK_ISO_PER_SEC * dt;
          const candidateT = auto.total === 0 ? 1 : Math.min(1, candidateDist / auto.total);
          const candidatePt = samplePolyline(auto.path, candidateT);
          // Solid world: wait at a closed rail gate or behind a honking actor.
          if (!railBlockedMove(prevPt, candidatePt) && actorClear(candidatePt)) {
            auto.dist = candidateDist;
          }
          const t = auto.total === 0 ? 1 : Math.min(1, auto.dist / auto.total);
          const nextPt = samplePolyline(auto.path, t);
          const screenDx = (nextPt.x - playerPosRef.current.x - (nextPt.y - playerPosRef.current.y)) * 32;
          if (Math.abs(screenDx) > 0.2) {
            facingRef.current = screenDx >= 0 ? 1 : -1;
          }
          playerPosRef.current = nextPt;
          if (t >= 1) {
            autoWalkRef.current = null;
            setIsAutoWalking(false);
            moving = false;
            setPopupOpen(true);
          }
        } else {
          const keys = keysRef.current;
          let sx = 0;
          let sy = 0;
          if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
          if (keys.has('d') || keys.has('arrowright')) sx += 1;
          if (keys.has('w') || keys.has('arrowup')) sy -= 1;
          if (keys.has('s') || keys.has('arrowdown')) sy += 1;

          if (sx !== 0 || sy !== 0) {
            moving = true;
            const len = Math.hypot(sx, sy);
            const isoDelta = screenDeltaToIso(
              (sx / len) * WALK_SCREEN_PX_PER_SEC * dt,
              (sy / len) * WALK_SCREEN_PX_PER_SEC * dt,
            );
            if (sx !== 0) {
              facingRef.current = sx > 0 ? 1 : -1;
            }

            const prev = playerPosRef.current;
            const slid = resolveSlideCollision(
              prev.x,
              prev.y,
              prev.x + isoDelta.x,
              prev.y + isoDelta.y,
              PLAYER_RADIUS,
              ALL_COLLIDERS,
              1.5,
              58.5,
            );

            // Enforce tight corridor, phase blocker, closed rail gate, solid props/NPCs and traffic
            const inCorridor = isInsideWalkableCorridor(slid.x, slid.y, knowsShortcutRef.current);
            const blocker = activeBlockerRef.current;
            const pastBlocker =
              blocker !== null &&
              roadProgressAlongMain(slid.x, slid.y) > blocker.maxRoadIndex;

            if (inCorridor && !pastBlocker && !railBlockedMove(prev, slid) && actorClear(slid)) {
              playerPosRef.current = slid;
            } else {
              // Allow sliding along X or Y individually if still valid
              const tryX = { x: slid.x, y: prev.y };
              const tryY = { x: prev.x, y: slid.y };
              const okX =
                isInsideWalkableCorridor(tryX.x, tryX.y, knowsShortcutRef.current) &&
                (!blocker || roadProgressAlongMain(tryX.x, tryX.y) <= blocker.maxRoadIndex) &&
                !railBlockedMove(prev, tryX) &&
                actorClear(tryX);
              const okY =
                isInsideWalkableCorridor(tryY.x, tryY.y, knowsShortcutRef.current) &&
                (!blocker || roadProgressAlongMain(tryY.x, tryY.y) <= blocker.maxRoadIndex) &&
                !railBlockedMove(prev, tryY) &&
                actorClear(tryY);
              if (okX) {
                playerPosRef.current = tryX;
              } else if (okY) {
                playerPosRef.current = tryY;
              }
            }
          }
        }
        applyActorDom(playerRef.current, playerFlipRef.current, playerPosRef.current, moving);
        if (moving) playSfx('footstep', 0.6);
      } else {
        applyActorDom(playerRef.current, playerFlipRef.current, playerPosRef.current, false);
      }

      // Smooth camera follow
      const targetCam = isoToScreen(playerPosRef.current.x, playerPosRef.current.y);
      const lerp = 1 - Math.exp(-8 * dt);
      cameraPosRef.current = {
        x: cameraPosRef.current.x + (targetCam.x - cameraPosRef.current.x) * lerp,
        y: cameraPosRef.current.y + (targetCam.y - cameraPosRef.current.y) * lerp,
      };

      const vp = viewportRef.current;
      if (cameraRef.current && vp) {
        const vw = vp.clientWidth || 1280;
        const vh = vp.clientHeight || 720;
        const tx = vw / 2 - cameraPosRef.current.x;
        const ty = vh / 2 - cameraPosRef.current.y - 24;
        cameraRef.current.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`);
      }

      // Edge-triggered objective proximity check
      const target = activeLandmarkRef.current;
      const dist = Math.hypot(playerPosRef.current.x - target.x, playerPosRef.current.y - target.y);
      const isNear = dist <= INTERACTION_RADIUS;
      if (isNear !== nearRef.current) {
        nearRef.current = isNear;
        setNearObjective(isNear);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleGoThere = () => {
    if (travelRef.current) return;
    const path = buildAutoWalkPath(playerPosRef.current, activeLandmark);
    const total = polylineLength(path);
    if (total < 1.0) {
      setPopupOpen(true);
      return;
    }
    autoWalkRef.current = { path, dist: 0, total };
    setIsAutoWalking(true);
    setPopupOpen(false);
  };

  const minutesLeft = GATE_CLOSE_MINUTES - displayMinutes;
  const isLate = minutesLeft < 0;
  const isTired = state.energy < 25;
  const canUseItem = state.item !== null && state.item !== 'cash' && !state.itemUsed;
  const timePressure = isLate ? 1 : minutesLeft < 15 ? Math.max(0, 1 - minutesLeft / 15) : 0;
  const sky = getSkyColors(displayMinutes);

  return (
    <div
      ref={viewportRef}
      className="relative h-screen w-screen overflow-hidden select-none bg-[#F6F7F8]"
    >
      {/* Full-screen 2.5D Isometric SVG World */}
      <svg
        className={`absolute inset-0 h-full w-full${railClosed ? ' rail-closed' : ''}`}
        aria-label="Walkable 2.5D Indian street"
        style={{ filter: isTired ? 'saturate(0.75)' : undefined, transition: 'filter 400ms ease' }}
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky.top} />
            <stop offset="100%" stopColor={sky.bottom} />
          </linearGradient>
          <pattern id="groundDots" width="72" height="36" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="8" r="1.7" fill="#C9D2DA" opacity="0.55" />
            <circle cx="42" cy="24" r="1.4" fill="#C9D2DA" opacity="0.4" />
            <circle cx="60" cy="10" r="1.2" fill="#FFFFFF" opacity="0.9" />
            <circle cx="26" cy="30" r="1.1" fill="#FFFFFF" opacity="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#skyGrad)" />

        <g ref={cameraRef}>
          {/* Ground plane: oversized and textured so its edge is never visible */}
          <polygon points={groundPoly} fill="#F6F7F8" />
          <polygon points={groundPoly} fill="url(#groundDots)" />
          {groundPatches.map((p) => (
            <ellipse
              key={p.id}
              cx={p.cx.toFixed(1)}
              cy={p.cy.toFixed(1)}
              rx={p.rx}
              ry={p.ry}
              fill={p.fill}
              opacity={p.opacity}
            />
          ))}
          {groundTufts.map((t) => (
            <path
              key={t.id}
              transform={`translate(${t.x.toFixed(1)}, ${t.y.toFixed(1)}) scale(${t.s})`}
              d="M 0 0 L -4 -9 M 0 0 L 0 -11 M 0 0 L 4 -8"
              fill="none"
              stroke="#1F7A4D"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
          ))}

          {/* Outer flavour districts: cricket maidan, sabzi mandi, water tank */}
          {FLAVOR_DISTRICTS.map((d) => (
            <FlavorDistrict key={d.id} district={d} />
          ))}

          {/* Winding S-curve road: cool kerb, white sidewalk, dark slate road, white dashes */}
          <path
            d={mainRoadD}
            fill="none"
            stroke="#222831"
            strokeWidth="130"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.08"
          />
          <path
            d={mainRoadD}
            fill="none"
            stroke="#C9D2DA"
            strokeWidth="124"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={mainRoadD}
            fill="none"
            stroke="#ECEFF1"
            strokeWidth="120"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={mainRoadD}
            fill="none"
            stroke="#3B424D"
            strokeWidth="104"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={mainRoadD}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeDasharray="16 18"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Zebra crossings near Auto Stand and Final Turn */}
          <ZebraCrossing x={12.2} y={6.8} angle={44.5} />
          <ZebraCrossing x={44.2} y={44.35} angle={65} />

          {/* Steel railway, closing boom gates and the fixed-timetable train */}
          <RailTrack />
          <RailGate closed={railClosed} />
          <g
            ref={trainRef}
            transform={`translate(${isoToScreen(RAIL_TRACK_START.x, RAIL_TRACK_START.y).x.toFixed(1)}, ${isoToScreen(RAIL_TRACK_START.x, RAIL_TRACK_START.y).y.toFixed(1)}) rotate(7.76)`}
            opacity="0.97"
            pointerEvents="none"
            style={{ display: 'none' }}
          >
            <g ref={trainMoveRef} transform={`translate(${TRAIN_START_X}, 0)`}>
              {[0, 46, 92].map((ox, i) => (
                <g key={i} transform={`translate(${ox - 70}, 0)`}>
                  {i === 2 ? (
                    <>
                      <path
                        d="M 0 -22 L 42 -22 L 42 0 L 0 0 Z"
                        fill={BRICK_LIGHT}
                        stroke={INK}
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <rect x="4" y="-17" width="24" height="8" rx="1.2" fill={SLATE} stroke={INK} strokeWidth="1" />
                    </>
                  ) : (
                    <>
                      <rect x="0" y="-20" width="42" height="20" rx="3" fill={WHITE} stroke={INK} strokeWidth="1.8" />
                      <rect x="5" y="-16" width="13" height="8" rx="1.2" fill={SLATE} stroke={INK} strokeWidth="1" />
                      <rect x="22" y="-20" width="16" height="20" fill={GREEN} stroke={INK} strokeWidth="1.4" />
                    </>
                  )}
                  <rect x="3" y="-3" width="36" height="3.5" rx="1" fill={YELLOW} stroke={INK} strokeWidth="0.8" />
                  <circle cx="10" cy="4" r="3.4" fill={INK} />
                  <circle cx="32" cy="4" r="3.4" fill={INK} />
                </g>
              ))}
            </g>
          </g>

          {/* Narrow Gali Shortcut (highlighted ONLY after asked_sharma) */}
          <path
            d={shortcutD}
            fill="none"
            stroke={knowsShortcut ? (rained ? '#B5472F' : '#1F7A4D') : '#B4BEC8'}
            strokeWidth={knowsShortcut ? '44' : '32'}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={knowsShortcut ? 0.92 : 0.3}
          />
          {knowsShortcut && (
            <path
              d={shortcutD}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeDasharray="8 8"
            />
          )}

          {/* Rain puddles when sudden_rain is active */}
          {rained && <RainPuddles />}

          {/* Landmark ground pads & golden diamond objective marker */}
          {LANDMARKS.map((lm) => {
            const sp = isoToScreen(lm.x, lm.y);
            const isActive = lm.id === activeLandmark.id;
            return (
              <g key={lm.id} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
                <ellipse
                  rx={isActive ? 42 : 24}
                  ry={isActive ? 21 : 12}
                  fill={isActive ? '#F4B400' : '#FFF4DC'}
                  stroke="#222831"
                  strokeWidth="2"
                  opacity={isActive ? 0.88 : 0.5}
                />
                {isActive && (
                  <>
                    <ellipse
                      rx="54"
                      ry="27"
                      fill="none"
                      stroke="#B5472F"
                      strokeWidth="3"
                      className="iso-beacon"
                    />
                    <polygon
                      points="0,-24 44,0 0,24 -44,0"
                      fill="none"
                      stroke="#F4B400"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                  </>
                )}
                <rect
                  x={-(lm.label.length * 3.4 + 6)}
                  y="24"
                  width={lm.label.length * 6.8 + 12}
                  height="15"
                  rx="4"
                  fill={isActive ? '#222831' : '#FFF4DC'}
                  stroke="#222831"
                  strokeWidth="1.2"
                  opacity="0.9"
                />
                <text
                  y="34.5"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill={isActive ? '#F4B400' : '#222831'}
                >
                  {lm.label}
                </text>
              </g>
            );
          })}

          {/* Depth-sorted buildings, props, NPCs, blocker, ambient traffic, player & travel vehicle */}
          <g ref={depthLayerRef}>
            {buildingPolys.map(({ building, poly }) => (
              <IsoBuilding key={building.id} building={building} poly={poly} />
            ))}

            {WORLD_PROPS.map((prop) => (
              <StreetProp
                key={prop.id}
                kind={prop.kind}
                x={prop.x}
                y={prop.y}
                color={prop.color}
                gateState={prop.kind === 'college_arch' ? gateVisualState : undefined}
              />
            ))}

            {/* Locked shortcut gali shows subtle cones outside the main road curve */}
            {!knowsShortcut && (
              <>
                <StreetProp kind="cones" x={43.4} y={41.6} />
                <StreetProp kind="cones" x={45.9} y={40.0} />
              </>
            )}

            {WORLD_NPCS.map((npc) => (
              <NpcFigure key={npc.id} npc={npc} />
            ))}

            {activeBlocker && <PhaseBlocker blocker={activeBlocker} />}

            {/* Dynamic SVG prop for the active complication at the event stop */}
            {showEventGroundProps && state.eventId && <EventGroundProps eventId={state.eventId} />}

            {/* Ambient traffic with honk/abuse bubbles (updated via rAF) */}
            <g ref={ambientAutoRef} data-depth="10">
              <VehicleSprite kind="shared" />
              <g ref={ambientAutoBubbleRef} style={{ display: 'none' }}>
                <rect x="-46" y="-78" width="92" height="20" rx="6" fill={WHITE} stroke={INK} strokeWidth="2" />
                <polygon points="-6,-58 6,-58 0,-51" fill={WHITE} stroke={INK} strokeWidth="2" />
                <text ref={ambientAutoTextRef} x="0" y="-64" textAnchor="middle" fontSize="8.5" fontWeight="900" fill={INK} />
              </g>
            </g>
            <g ref={ambientPed1Ref} data-depth="12">
              <PedestrianSprite variant={1} />
              <g ref={ambientPed1BubbleRef} style={{ display: 'none' }}>
                <rect x="-42" y="-70" width="84" height="19" rx="6" fill={WHITE} stroke={INK} strokeWidth="2" />
                <polygon points="-5,-51 5,-51 0,-44" fill={WHITE} stroke={INK} strokeWidth="2" />
                <text ref={ambientPed1TextRef} x="0" y="-56.5" textAnchor="middle" fontSize="8" fontWeight="900" fill={INK} />
              </g>
            </g>
            <g ref={ambientPed2Ref} data-depth="20">
              <PedestrianSprite variant={2} />
              <g ref={ambientPed2BubbleRef} style={{ display: 'none' }}>
                <rect x="-42" y="-70" width="84" height="19" rx="6" fill={WHITE} stroke={INK} strokeWidth="2" />
                <polygon points="-5,-51 5,-51 0,-44" fill={WHITE} stroke={INK} strokeWidth="2" />
                <text ref={ambientPed2TextRef} x="0" y="-56.5" textAnchor="middle" fontSize="8" fontWeight="900" fill={INK} />
              </g>
            </g>

            {/* Reference-matched Student Player figure */}
            <g
              ref={playerRef}
              data-depth="12"
              style={{ display: travelVehicle ? 'none' : undefined }}
            >
              <g ref={playerFlipRef}>
                <PlayerSprite />
              </g>
              <rect x="-18" y="-66" width="36" height="13" rx="4" fill="#222831" opacity="0.92" />
              <text y="-56" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">
                YOU
              </text>
            </g>

            {/* Travel vehicle sprite */}
            <g
              ref={travelVehicleRef}
              data-depth="12"
              style={{ display: travelVehicle ? undefined : 'none' }}
            >
              <g ref={travelFlipRef}>
                {travelVehicle && <VehicleSprite kind={travelVehicle} />}
              </g>
            </g>
          </g>

          {/* Train horn bubble while the train waits for the player to clear the tracks */}
          <g
            ref={trainHornRef}
            transform={`translate(${isoToScreen(26, 19).x.toFixed(1)}, ${(isoToScreen(26, 19).y - 76).toFixed(1)})`}
            pointerEvents="none"
            style={{ display: 'none' }}
          >
            <rect x="-50" y="-30" width="100" height="21" rx="6" fill={WHITE} stroke={INK} strokeWidth="2" />
            <polygon points="-6,-9 6,-9 0,-2" fill={WHITE} stroke={INK} strokeWidth="2" />
            <text x="0" y="-16" textAnchor="middle" fontSize="8.5" fontWeight="900" fill={BRICK}>
              HONK! HAT JAO!
            </text>
          </g>

          {/* Overhead drooping wires */}
          <g fill="none" stroke="#222831" strokeWidth="1.5" opacity="0.45" pointerEvents="none">
            {wirePaths.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>

          {/* Life overlays (chai steam, overhead footbridge, railway crossing warning) */}
          {showRailFootbridge && <RailFootbridge used={tookFootbridge} />}
          <ChaiSteam />
          {crossingJam && <CrossingQueueWarning />}
        </g>
      </svg>

      {/* Screen-wide subtle rain streaks while rain is actively pouring */}
      {showActiveRain && (
        <div className="rain-overlay fixed inset-0 pointer-events-none opacity-30 z-10" />
      )}

      {/* Visible toast when energy hit 0 and forced rest triggered (+10 min, +20 energy) */}
      {showRestToast && (
        <button
          type="button"
          onClick={() => setShowRestToast(false)}
          className="fixed left-1/2 top-4 -translate-x-1/2 z-30 rounded-xl border-2 border-ink bg-brick px-4 py-2 text-xs font-extrabold text-cream shadow-[3px_3px_0_#222831] cursor-pointer"
        >
          Exhausted! Forced rest taken: +10 min, +20 energy (tap to dismiss)
        </button>
      )}

      {/* Time pressure: subtle amber/brick edge vignette as 9:30 nears */}
      {timePressure > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background: `radial-gradient(ellipse at center, rgba(181,71,47,0) 52%, rgba(181,71,47,${(
              0.3 * timePressure
            ).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {/* Fatigue: slate edge vignette (world also desaturates) */}
      {isTired && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(34,40,49,0) 48%, rgba(34,40,49,0.36) 100%)',
          }}
        />
      )}

      {/* Top-Left White Torn-Ticket Status Strip */}
      <div className="absolute left-3 top-3 z-20 flex flex-col gap-2 max-w-[360px]">
        <div className="rounded-xl border-2 border-ink bg-white px-3 py-2 shadow-[3px_3px_0_#222831] flex items-stretch gap-3">
          <div
            key={`hud-clock-${deltaSeq}`}
            className={`flex flex-col justify-center rounded-md px-1 -mx-1 ${
              lastDelta?.minutes ? 'flash-loss flash-on-white' : ''
            }`}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink/55 leading-none">
              {travelVehicle ? 'Travelling...' : 'Clock'}
            </p>
            <p className="text-[22px] font-extrabold leading-tight tabular-nums">
              {formatTime(displayMinutes)}
            </p>
            <p className={`text-[10px] font-bold ${isLate ? 'text-brick' : 'text-auto-green'}`}>
              {isLate ? `${Math.abs(minutesLeft)}m late` : `${minutesLeft}m left`}
            </p>
          </div>
          <div className="w-[1.5px] bg-ink/15 my-1" />
          <div
            key={`hud-cash-${deltaSeq}`}
            className={`flex flex-col justify-center min-w-[52px] rounded-md px-1 -mx-1 ${hudDeltaClass(
              lastDelta?.money,
            )}`}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink/55 leading-none">Cash</p>
            <p className={`text-xl font-extrabold leading-tight tabular-nums ${state.money < 30 ? 'text-brick' : ''}`}>
              ₹{state.money}
            </p>
          </div>
          <div className="w-[1.5px] bg-ink/15 my-1" />
          <div className="flex flex-col justify-center gap-1 flex-1 min-w-0">
            <PipRow
              label="Energy"
              value={state.energy}
              tone={isTired ? 'bg-brick' : state.energy < 50 ? 'bg-auto-yellow' : 'bg-auto-green'}
              flashKey={`hud-energy-${deltaSeq}`}
              flashClass={hudDeltaClass(lastDelta?.energy)}
            />
            <PipRow
              label="Battery"
              value={state.battery}
              tone={state.battery <= 10 ? 'bg-brick' : 'bg-auto-green'}
              flashKey={`hud-battery-${deltaSeq}`}
              flashClass={hudDeltaClass(lastDelta?.battery)}
            />
            {isTired && (
              <p className="text-[9px] font-bold leading-none text-brick">Thak gaye! Walking is slower.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border-2 border-ink border-l-[6px] border-l-auto-yellow bg-white px-3 py-2 shadow-[3px_3px_0_#222831] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink/55">Objective</p>
            <p className="text-xs font-extrabold truncate">
              {activeLandmark.label} — {activeLandmark.promptText}
            </p>
          </div>
          {nearObjective && !travelVehicle && !isAutoWalking ? (
            <span className="shrink-0 rounded-lg border-2 border-ink/40 bg-[#F6F7F8] px-2 py-1 text-[10px] font-extrabold text-auto-green">
              Here
            </span>
          ) : (
            <button
              type="button"
              onClick={handleGoThere}
              disabled={actionLock || travelVehicle !== null || isAutoWalking}
              className="shrink-0 rounded-lg border-2 border-ink bg-auto-yellow px-2.5 py-1 text-[11px] font-bold text-ink cursor-pointer disabled:opacity-50"
            >
              {travelVehicle ? 'En route' : isAutoWalking ? 'Walking...' : 'Go there'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {canUseItem && (
            <button
              type="button"
              disabled={actionLock}
              onClick={useItem}
              className="rounded-lg border-2 border-ink bg-auto-yellow px-2.5 py-1 text-[11px] font-bold text-ink shadow-[2px_2px_0_#222831] cursor-pointer"
            >
              {state.item === 'powerbank' ? 'Use Power Bank (+40%)' : 'Eat Tiffin (+25E)'}
            </button>
          )}
          <a
            href="?classic=1"
            className="rounded-lg border-2 border-ink bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-[2px_2px_0_#222831]"
          >
            Classic UI
          </a>
          <button
            type="button"
            onClick={resetGame}
            className="rounded-lg border-2 border-ink bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brick shadow-[2px_2px_0_#222831] cursor-pointer"
          >
            Restart
          </button>
        </div>
      </div>

      {/* Top-Right Compact Minimap (reuses Map.tsx) */}
      <div className="absolute right-3 top-3 z-20">
        <Map compact />
      </div>

      {/* Travel banner (Space to skip) */}
      {travelVehicle && (
        <div className="absolute left-1/2 bottom-[102px] -translate-x-1/2 z-20 rounded-xl border-2 border-ink bg-white px-4 py-2 text-xs font-extrabold text-ink shadow-[3px_3px_0_#222831] flex items-center gap-1.5 whitespace-nowrap">
          Travelling by {travelVehicle.toUpperCase()} · Press{' '}
          <span className="rounded-md border-2 border-ink bg-auto-yellow px-1.5 py-0.5 text-[10px]">Space</span> to skip
        </div>
      )}

      {/* Center Interaction Cue */}
      {!travelVehicle && nearObjective && !popupOpen && !phoneOpen && !isAutoWalking && (
        <button
          type="button"
          onClick={() => setPopupOpen(true)}
          className="absolute left-1/2 bottom-[102px] -translate-x-1/2 z-20 rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-xs font-extrabold text-ink shadow-[3px_3px_0_#222831] cursor-pointer flex items-center gap-2 whitespace-nowrap hover:bg-[#F6F7F8]"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-ink bg-auto-yellow text-[10px] font-extrabold leading-none">
            E
          </span>
          {activeLandmark.promptText}
        </button>
      )}

      {/* Bottom Controls Hint (when away from spot) */}
      {!travelVehicle && !nearObjective && !popupOpen && !phoneOpen && (
        <div className="absolute left-1/2 bottom-[102px] -translate-x-1/2 z-20 rounded-lg border border-ink/40 bg-white/90 px-3 py-1 text-[11px] font-semibold text-ink/80">
          WASD / Arrows to walk · Head to <strong>{activeLandmark.label}</strong>
        </div>
      )}

      {/* Bottom-Left Phone Button + Bottom Dialogue Bar */}
      <div className="absolute left-3 right-3 bottom-3 z-20 flex items-end gap-3">
        <button
          type="button"
          onClick={() => setPhoneOpen(true)}
          aria-label={`Open phone (${state.battery}% battery)`}
          title="Open phone"
          className={`shrink-0 h-[78px] w-[78px] rounded-full border-2 border-ink shadow-[3px_3px_0_#222831] flex flex-col items-center justify-center cursor-pointer transition hover:-translate-y-0.5 ${
            state.battery === 0 ? 'bg-[#ECEFF1] text-ink/60' : 'bg-white text-ink hover:bg-auto-yellow/30'
          }`}
        >
          <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true">
            <rect x="4" y="1.5" width="12" height="21" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <line x1="8" y1="19" x2="12" y2="19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span className={`text-[10px] font-extrabold leading-none mt-0.5 tabular-nums ${state.battery <= 10 ? 'text-brick' : ''}`}>
            {state.battery}%
          </span>
        </button>
        <div className="flex-1 min-w-0">
          <Dialogue />
        </div>
      </div>

      {/* Ticket Popup Modal (reuses existing CenterScene & store actions) */}
      {popupOpen && !travelVehicle && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setPopupOpen(false)}
        >
          <div
            className="relative w-full max-w-xl max-h-[82vh] overflow-y-auto rounded-2xl border-2 border-ink bg-white p-5 shadow-[8px_8px_0_#222831]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPopupOpen(false)}
              className="absolute right-3 top-3 rounded-lg border border-ink/40 bg-[#F6F7F8] px-2 py-0.5 text-xs font-extrabold cursor-pointer"
              title="Close (Escape)"
            >
              Esc ✕
            </button>
            <CenterScene />
          </div>
        </div>
      )}
    </div>
  );
}
