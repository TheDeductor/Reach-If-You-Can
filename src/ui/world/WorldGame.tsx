import { useEffect, useMemo, useRef, useState } from 'react';
import { GATE_CLOSE_MINUTES, formatTime } from '../../game/state';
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
  INTERACTION_RADIUS,
  LANDMARKS,
  MAIN_ROAD,
  SHORTCUT_GALI,
  buildAutoWalkPath,
  getLandmarkByPhase,
} from './layout';

const PLAYER_RADIUS = 0.42;
const WALK_SCREEN_PX_PER_SEC = 230;
const AUTO_WALK_ISO_PER_SEC = 6.5;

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

export function WorldGame() {
  const state = useGameStore((s) => s.state);
  const phoneOpen = useGameStore((s) => s.phoneOpen);
  const setPhoneOpen = useGameStore((s) => s.setPhoneOpen);
  const useItem = useGameStore((s) => s.useItem);
  const resetGame = useGameStore((s) => s.resetGame);
  const actionLock = useGameStore((s) => s.actionLock);

  const activeLandmark = getLandmarkByPhase(state.phase);
  const knowsShortcut = state.memory.includes('asked_sharma');
  const rained = state.eventId === 'sudden_rain';

  const [popupOpen, setPopupOpen] = useState(false);
  const [nearObjective, setNearObjective] = useState(true);
  const [isAutoWalking, setIsAutoWalking] = useState(false);

  // Refs updated at 60 FPS inside rAF — zero React re-renders per frame
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<SVGGElement | null>(null);
  const depthLayerRef = useRef<SVGGElement | null>(null);
  const playerRef = useRef<SVGGElement | null>(null);
  const playerFlipRef = useRef<SVGGElement | null>(null);

  const initialSpot = getLandmarkByPhase(state.phase);
  const playerPosRef = useRef<IsoPoint>({ x: initialSpot.x, y: initialSpot.y });
  const cameraPosRef = useRef(isoToScreen(initialSpot.x, initialSpot.y));
  const facingRef = useRef<1 | -1>(1);
  const lastDepthBucketRef = useRef(-999);
  const keysRef = useRef<Set<string>>(new Set());
  const autoWalkRef = useRef<{ path: IsoPoint[]; dist: number; total: number } | null>(null);
  const nearRef = useRef(true);
  const popupOpenRef = useRef(false);
  const phoneOpenRef = useRef(false);
  const activeLandmarkRef = useRef(activeLandmark);

  popupOpenRef.current = popupOpen;
  phoneOpenRef.current = phoneOpen;
  activeLandmarkRef.current = activeLandmark;

  // Close popup automatically when leaving a phase cleanly to the next stop
  const prevPhaseRef = useRef(state.phase);
  useEffect(() => {
    if (prevPhaseRef.current !== state.phase) {
      prevPhaseRef.current = state.phase;
      setPopupOpen(false);
      // Clear held keys on phase switch so player stops cleanly
      keysRef.current.clear();
    }
  }, [state.phase]);

  // Precomputed static road/ground strings
  const groundPoly = useMemo(() => isoGroundQuad(-2, -2, 36, 36), []);
  const mainRoadD = useMemo(() => buildRoadPathD(MAIN_ROAD), []);
  const shortcutD = useMemo(() => buildRoadPathD(SHORTCUT_GALI), []);
  const buildingPolys = useMemo(
    () =>
      BUILDINGS.map((b) => ({
        ...b,
        poly: isoBoxPolygons(b.x, b.y, b.w, b.d, b.h),
      })),
    [],
  );

  // Keyboard listeners with strict typing guard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(document.activeElement)) {
        return;
      }

      const key = e.key.toLowerCase();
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

    const applyPlayerDom = (moving: boolean) => {
      const p = playerPosRef.current;
      const sp = isoToScreen(p.x, p.y);
      const pEl = playerRef.current;
      if (pEl) {
        pEl.setAttribute('transform', `translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`);
        pEl.dataset.depth = (p.x + p.y).toFixed(2);
        pEl.classList.toggle('iso-walking', moving);
      }
      if (playerFlipRef.current) {
        playerFlipRef.current.setAttribute('transform', `scale(${facingRef.current}, 1)`);
      }

      // Only re-sort DOM children when depth bucket actually changes
      const bucket = Math.floor((p.x + p.y) * 2);
      if (bucket !== lastDepthBucketRef.current) {
        lastDepthBucketRef.current = bucket;
        sortDepthChildren(depthLayerRef.current);
      }
    };

    applyPlayerDom(false);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let moving = false;

      if (!popupOpenRef.current && !phoneOpenRef.current) {
        const auto = autoWalkRef.current;
        if (auto) {
          moving = true;
          auto.dist += AUTO_WALK_ISO_PER_SEC * dt;
          const t = auto.total === 0 ? 1 : Math.min(1, auto.dist / auto.total);
          const nextPt = samplePolyline(auto.path, t);
          const dx = nextPt.x - playerPosRef.current.x;
          const dy = nextPt.y - playerPosRef.current.y;
          const screenDx = (dx - dy) * 32;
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
            const nsx = (sx / len) * WALK_SCREEN_PX_PER_SEC * dt;
            const nsy = (sy / len) * WALK_SCREEN_PX_PER_SEC * dt;
            const isoDelta = screenDeltaToIso(nsx, nsy);

            if (sx !== 0) {
              facingRef.current = sx > 0 ? 1 : -1;
            }

            const prev = playerPosRef.current;
            playerPosRef.current = resolveSlideCollision(
              prev.x,
              prev.y,
              prev.x + isoDelta.x,
              prev.y + isoDelta.y,
              PLAYER_RADIUS,
              COLLIDERS,
            );
          }
        }
      }

      applyPlayerDom(moving);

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
    const path = buildAutoWalkPath(playerPosRef.current, activeLandmark);
    const total = polylineLength(path);
    if (total < 0.8) {
      setPopupOpen(true);
      return;
    }
    autoWalkRef.current = { path, dist: 0, total };
    setIsAutoWalking(true);
    setPopupOpen(false);
  };

  const minutesLeft = GATE_CLOSE_MINUTES - state.minutes;
  const isLate = minutesLeft < 0;
  const isTired = state.energy < 25;
  const canUseItem = state.item !== null && state.item !== 'cash' && !state.itemUsed;

  return (
    <div
      ref={viewportRef}
      className="relative h-screen w-screen overflow-hidden select-none bg-[#DCEBF2]"
    >
      {/* Full-screen 2.5D Isometric SVG World */}
      <svg className="absolute inset-0 h-full w-full" aria-label="Walkable 2.5D Indian street">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CBE5EE" />
            <stop offset="100%" stopColor="#FFF4DC" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#skyGrad)" />

        <g ref={cameraRef}>
          {/* Isometric ground plane */}
          <polygon points={groundPoly} fill="#E7D8B6" stroke="#222831" strokeWidth="2" />

          {/* Winding main road */}
          <path
            d={mainRoadD}
            fill="none"
            stroke="#3B424D"
            strokeWidth="62"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={mainRoadD}
            fill="none"
            stroke="#FFF4DC"
            strokeWidth="3"
            strokeDasharray="12 14"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Railway track across Crossing */}
          {(() => {
            const a = isoToScreen(11.5, 11.8);
            const b = isoToScreen(18.5, 8.2);
            return (
              <g opacity="0.85">
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#B5472F" strokeWidth="6" />
                <line x1={a.x} y1={a.y + 8} x2={b.x} y2={b.y + 8} stroke="#B5472F" strokeWidth="6" />
                <line
                  x1={a.x}
                  y1={a.y + 4}
                  x2={b.x}
                  y2={b.y + 4}
                  stroke="#222831"
                  strokeWidth="10"
                  strokeDasharray="3 12"
                />
              </g>
            );
          })()}

          {/* Narrow shortcut gali (highlighted ONLY after asked_sharma) */}
          <path
            d={shortcutD}
            fill="none"
            stroke={knowsShortcut ? (rained ? '#B5472F' : '#1F7A4D') : '#6B7280'}
            strokeWidth={knowsShortcut ? '28' : '22'}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={knowsShortcut ? 0.9 : 0.3}
          />
          {knowsShortcut && (
            <path
              d={shortcutD}
              fill="none"
              stroke="#FFF4DC"
              strokeWidth="2.5"
              strokeDasharray="7 7"
            />
          )}

          {/* Landmark ground pads & objective beacon */}
          {LANDMARKS.map((lm) => {
            const sp = isoToScreen(lm.x, lm.y);
            const isActive = lm.id === activeLandmark.id;
            return (
              <g key={lm.id} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
                <ellipse
                  rx={isActive ? 34 : 24}
                  ry={isActive ? 17 : 12}
                  fill={isActive ? '#F4B400' : '#FFF4DC'}
                  stroke="#222831"
                  strokeWidth="2"
                  opacity={isActive ? 0.9 : 0.55}
                />
                {isActive && (
                  <ellipse
                    rx="44"
                    ry="22"
                    fill="none"
                    stroke="#B5472F"
                    strokeWidth="3"
                    className="iso-beacon"
                  />
                )}
                <text
                  y="30"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill="#222831"
                >
                  {lm.label}
                </text>
              </g>
            );
          })}

          {/* Depth-sorted buildings + player */}
          <g ref={depthLayerRef}>
            {buildingPolys.map((b) => (
              <g key={b.id} data-depth={b.poly.depth.toFixed(2)}>
                <polygon points={b.poly.shadow} fill="#222831" opacity="0.16" />
                <polygon points={b.poly.left} fill={b.left} stroke="#222831" strokeWidth="2" />
                <polygon points={b.poly.right} fill={b.right} stroke="#222831" strokeWidth="2" />
                <polygon points={b.poly.top} fill={b.roof} stroke="#222831" strokeWidth="2" />
                {b.label && (
                  <text
                    x={b.poly.topCenter.x}
                    y={b.poly.topCenter.y + 4}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="800"
                    fill="#222831"
                  >
                    {b.label}
                  </text>
                )}
              </g>
            ))}

            {/* Stage 1 simple walkable player figure (upgraded in Stage 2) */}
            <g ref={playerRef} data-depth="8">
              <ellipse rx="13" ry="6.5" fill="#222831" opacity="0.28" />
              <g ref={playerFlipRef}>
                <g className="iso-leg-a">
                  <rect x="-5" y="-14" width="4" height="14" rx="2" fill="#222831" />
                </g>
                <g className="iso-leg-b">
                  <rect x="1" y="-14" width="4" height="14" rx="2" fill="#222831" />
                </g>
                <g className="iso-body">
                  <rect x="-8" y="-30" width="16" height="18" rx="4" fill="#1F7A4D" stroke="#222831" strokeWidth="2" />
                  <circle cx="0" cy="-38" r="8" fill="#E3B18A" stroke="#222831" strokeWidth="2" />
                  <path d="M -8 -39 Q 0 -50 8 -39 Z" fill="#222831" />
                  <circle cx="3" cy="-38" r="1.4" fill="#222831" />
                </g>
              </g>
              <rect
                x="-18"
                y="-64"
                width="36"
                height="13"
                rx="4"
                fill="#222831"
                opacity="0.88"
              />
              <text y="-54" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFF4DC">
                YOU
              </text>
            </g>
          </g>
        </g>
      </svg>

      {/* Top-Left Compact Floating HUD */}
      <div className="absolute left-3 top-3 z-20 flex flex-col gap-2 max-w-[300px]">
        <div className="rounded-xl border-2 border-ink bg-white/95 px-3 py-2 shadow-[3px_3px_0_#222831] flex items-center gap-3">
          <div>
            <p className="text-[9.5px] font-bold uppercase text-ink/60 leading-none">Clock</p>
            <p className="text-lg font-extrabold leading-tight tabular-nums">{formatTime(state.minutes)}</p>
            <p className={`text-[10px] font-bold ${isLate ? 'text-brick' : 'text-auto-green'}`}>
              {isLate ? `${Math.abs(minutesLeft)}m late` : `${minutesLeft}m left`}
            </p>
          </div>
          <div className="h-9 w-[1.5px] bg-ink/15" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs font-extrabold tabular-nums">
            <span className={state.money < 30 ? 'text-brick' : ''}>₹{state.money}</span>
            <span className={state.battery <= 10 ? 'text-brick' : ''}>{state.battery}%</span>
            <span className={`col-span-2 text-[11px] ${isTired ? 'text-brick' : 'text-auto-green'}`}>
              Energy {state.energy}/100 {isTired ? '· Thak gaye!' : ''}
            </span>
          </div>
        </div>

        <div className="rounded-xl border-2 border-ink bg-auto-yellow/95 px-3 py-2 shadow-[3px_3px_0_#222831] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink/70">Objective</p>
            <p className="text-xs font-extrabold truncate">{activeLandmark.label} — {activeLandmark.promptText}</p>
          </div>
          <button
            type="button"
            onClick={handleGoThere}
            disabled={actionLock}
            className="shrink-0 rounded-lg border-2 border-ink bg-auto-green px-2.5 py-1 text-[11px] font-bold text-cream cursor-pointer disabled:opacity-50"
          >
            {isAutoWalking ? 'Walking...' : 'Go there'}
          </button>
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

      {/* Center Interaction Cue */}
      {nearObjective && !popupOpen && !phoneOpen && (
        <button
          type="button"
          onClick={() => setPopupOpen(true)}
          className="absolute left-1/2 bottom-[102px] -translate-x-1/2 z-20 rounded-xl border-2 border-ink bg-auto-yellow px-4 py-2 text-sm font-extrabold text-ink shadow-[4px_4px_0_#222831] cursor-pointer animate-bounce"
        >
          Press E · {activeLandmark.promptText}
        </button>
      )}

      {/* Bottom Controls Hint (when away from spot) */}
      {!nearObjective && !popupOpen && !phoneOpen && (
        <div className="absolute left-1/2 bottom-[102px] -translate-x-1/2 z-20 rounded-lg border border-ink/40 bg-white/90 px-3 py-1 text-[11px] font-semibold text-ink/80">
          WASD / Arrows to walk · Head to <strong>{activeLandmark.label}</strong>
        </div>
      )}

      {/* Bottom-Left Phone Button + Bottom Dialogue Bar */}
      <div className="absolute left-3 right-3 bottom-3 z-20 flex items-end gap-3">
        <button
          type="button"
          onClick={() => setPhoneOpen(true)}
          className={`shrink-0 h-[78px] w-[78px] rounded-2xl border-2 border-ink shadow-[3px_3px_0_#222831] flex flex-col items-center justify-center cursor-pointer transition hover:-translate-y-0.5 ${
            state.battery === 0 ? 'bg-ink/75 text-cream' : 'bg-ink text-cream hover:bg-auto-green'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider">Phone</span>
          <span className={`text-lg font-extrabold leading-none mt-0.5 ${state.battery <= 10 ? 'text-auto-yellow' : ''}`}>
            {state.battery}%
          </span>
        </button>
        <div className="flex-1 min-w-0">
          <Dialogue />
        </div>
      </div>

      {/* Ticket Popup Modal (reuses existing CenterScene & store actions) */}
      {popupOpen && (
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
              className="absolute right-3 top-3 rounded-lg border border-ink/40 bg-cream px-2 py-0.5 text-xs font-extrabold cursor-pointer"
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
