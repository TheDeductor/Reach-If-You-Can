import { EventId } from '../../game/state';
import { isoToScreen } from './iso';
import {
  BRICK,
  COOL,
  COOL_DARK,
  GREEN,
  GREEN_DARK,
  INK,
  OFF,
  SHADOW,
  SLATE,
  WHITE,
  WOOD,
  WOOD_DARK,
  YELLOW,
} from './palette';
import { PropArt, VehicleSprite } from './Sprites';

/** Vehicle queue coordinates for crossing_jam — all strictly before the railway tracks (progress < 5.3). */
export const CROSSING_JAM_QUEUE: ReadonlyArray<{
  id: string;
  kind: 'auto' | 'scooter';
  x: number;
  y: number;
  color?: string;
}> = [
  { id: 'jam-auto-1', kind: 'auto', x: 22.9, y: 13.7 },
  { id: 'jam-sc-1', kind: 'scooter', x: 21.7, y: 13.1, color: YELLOW },
  { id: 'jam-sc-2', kind: 'scooter', x: 20.9, y: 12.1, color: GREEN },
];

/**
 * Cool-white sky backdrop. The white/off-white palette stays neutral all
 * run; time pressure is shown with an edge vignette, not a cream wash.
 */
export function getSkyColors(minutes: number): { top: string; bottom: string } {
  // Keep the same signature; the tint only gets slightly cooler near 9:30.
  const t = Math.max(0, Math.min(1, minutes / 80));
  const r = Math.round(236 - 10 * t);
  const g = Math.round(243 - 6 * t);
  const b = Math.round(248 - 3 * t);
  return { top: `rgb(${r}, ${g}, ${b})`, bottom: '#FFFFFF' };
}

/** Rising steam wisps above Sharma ji's chai kettle */
export function ChaiSteam() {
  const sp = isoToScreen(17.0, 30.2);
  return (
    <g transform={`translate(${sp.x.toFixed(1)}, ${(sp.y - 30).toFixed(1)})`} pointerEvents="none">
      <path d="M -3 0 Q -6 -8 -2 -16" fill="none" stroke="#B9C5CF" strokeWidth="2.4" strokeLinecap="round" className="chai-steam-1" />
      <path d="M 1 -2 Q 5 -10 1 -19" fill="none" stroke="#B9C5CF" strokeWidth="2.2" strokeLinecap="round" className="chai-steam-2" />
      <path d="M 5 0 Q 2 -7 6 -14" fill="none" stroke="#B9C5CF" strokeWidth="1.8" strokeLinecap="round" className="chai-steam-3" />
    </g>
  );
}

// Puddles sit on the curb beside each stop of the S-road.
const PUDDLE_SPOTS = [
  { x: 11.5, y: 6.8 },
  { x: 22.8, y: 13.8 },
  { x: 24.4, y: 20.6 },
  { x: 20.0, y: 28.4 },
  { x: 29.0, y: 37.0 },
  { x: 39.2, y: 41.8 },
  { x: 48.0, y: 46.8 },
];

/** Rain puddles & animated ripple rings during sudden_rain */
export function RainPuddles() {
  return (
    <g pointerEvents="none">
      {PUDDLE_SPOTS.map((p, i) => {
        const sp = isoToScreen(p.x, p.y);
        return (
          <g key={i} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
            <ellipse rx="22" ry="10" fill="#8FB8C9" stroke={INK} strokeWidth="1" opacity="0.58" />
            <ellipse rx="10" ry="4.5" fill="none" stroke="#B9C5CF" strokeWidth="1.3" className="puddle-ripple" />
          </g>
        );
      })}
    </g>
  );
}

/** Flashing caution beacons & phatak-closed warning right before the railway barricade */
export function CrossingQueueWarning() {
  const sp = isoToScreen(24.9, 16.0);
  return (
    <g transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`} pointerEvents="none">
      {/* Left caution lamp */}
      <g transform="translate(-52, -10)">
        <rect x="-2.5" y="-32" width="5" height="32" fill={INK} />
        <circle cy="-36" r="6" fill={BRICK} stroke={INK} strokeWidth="1.6" className="crossing-lamp" />
        <circle cy="-36" r="10" fill={YELLOW} opacity="0.28" className="crossing-lamp" />
      </g>
      {/* Right caution lamp */}
      <g transform="translate(52, 8)">
        <rect x="-2.5" y="-32" width="5" height="32" fill={INK} />
        <circle cy="-36" r="6" fill={BRICK} stroke={INK} strokeWidth="1.6" className="crossing-lamp-alt" />
        <circle cy="-36" r="10" fill={YELLOW} opacity="0.28" className="crossing-lamp-alt" />
      </g>
      {/* Small warning board */}
      <g transform="translate(0, -54)">
        <rect x="-56" y="-11" width="112" height="18" rx="4" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
        <text textAnchor="middle" y="1" fontSize="8" fontWeight="900" fill={INK}>
          PHATAK BAND · TRAIN
        </text>
      </g>
      <circle cx="-4" cy="-35" r="2.2" fill={WHITE} opacity="0.8" />
    </g>
  );
}

/** Tiny dark tag pill above an event prop. */
function PropTag({ x = 0, y = 0, text, fill = INK, color = YELLOW }: { x?: number; y?: number; text: string; fill?: string; color?: string }) {
  const w = text.length * 5.2 + 12;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <rect x={-w / 2} y="-10" width={w} height="13" rx="3" fill={fill} stroke={INK} strokeWidth="1.2" opacity="0.95" />
      <text textAnchor="middle" y="-0.8" fontSize="6.8" fontWeight="900" fill={color}>
        {text}
      </text>
    </g>
  );
}

/**
 * Ground-level dynamic SVG props placed inside the depth-sorted layer for the active
 * complication during Beat 2 (event phase). Zero colliders added — strictly visual storytelling.
 */
export function EventGroundProps({ eventId }: { eventId: EventId }) {
  if (eventId === 'bus_breakdown') {
    const sp = isoToScreen(22.5, 13.6);
    const depth = (22.5 + 13.6).toFixed(2);
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`} pointerEvents="none">
        <VehicleSprite kind="bus" />
        {/* Hazard warning triangle on asphalt beside stalled bus */}
        <g transform="translate(42, 8)">
          <polygon points="0,-10 7,2 -7,2" fill={YELLOW} stroke={BRICK} strokeWidth="2" strokeLinejoin="round" />
          <line x1="0" y1="-6" x2="0" y2="-2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="0" cy="0" r="0.9" fill={INK} />
        </g>
        {/* Rising engine smoke puffs from front bonnet */}
        <g transform="translate(24, -30)">
          <circle cx="0" cy="0" r="6" fill="#9AA5B1" stroke={INK} strokeWidth="1" opacity="0.72" className="chai-steam-1" />
          <circle cx="6" cy="-6" r="7.5" fill="#B9C5CF" stroke={INK} strokeWidth="1" opacity="0.65" className="chai-steam-2" />
          <circle cx="-2" cy="-12" r="5.5" fill="#D4DCE3" stroke={INK} strokeWidth="1" opacity="0.6" className="chai-steam-3" />
        </g>
        <PropTag y={-54} text="SMOKE · STALLED" />
      </g>
    );
  }

  if (eventId === 'fuel_low') {
    const sp = isoToScreen(22.8, 13.9);
    const depth = (22.8 + 13.9).toFixed(2);
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`} pointerEvents="none">
        <VehicleSprite kind="bike" />
        {/* Reserve fuel warning badge */}
        <g transform="translate(0, -56)">
          <rect x="-34" y="-12" width="68" height="17" rx="5" fill={WHITE} stroke={BRICK} strokeWidth="1.8" />
          <polygon points="-5,5 5,5 0,10" fill={WHITE} stroke={BRICK} strokeWidth="1.4" />
          <path d="M -23 -8 Q -19 -3 -20 0 Q -23 2 -26 0 Q -27 -3 -23 -8 Z" fill={BRICK} stroke={INK} strokeWidth="0.9" />
          <text x="6" y="-0.5" textAnchor="middle" fontSize="7.4" fontWeight="900" fill={BRICK}>
            FUEL LOW
          </text>
        </g>
      </g>
    );
  }

  if (eventId === 'sudden_rain') {
    const sp = isoToScreen(25.6, 14.3);
    const depth = (25.6 + 14.3).toFixed(2);
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`} pointerEvents="none">
        {/* Dry concrete pad */}
        <polygon points="-40,8 0,26 42,6 2,-12" fill={OFF} stroke={INK} strokeWidth="1.6" />
        {/* Wooden bench underneath */}
        <g transform="translate(-2, 4)">
          <polygon points="-16,2 8,13 13,10 -11,-1" fill={WOOD} stroke={INK} strokeWidth="1.3" />
          <polygon points="-16,-5 8,6 8,0 -16,-11" fill={WOOD_DARK} stroke={INK} strokeWidth="1.2" />
        </g>
        {/* Four support poles */}
        <line x1="-30" y1="6" x2="-30" y2="-28" stroke={SLATE} strokeWidth="3" />
        <line x1="2" y1="20" x2="2" y2="-14" stroke={SLATE} strokeWidth="3" />
        <line x1="30" y1="6" x2="30" y2="-28" stroke={SLATE} strokeWidth="3" />
        <line x1="0" y1="-8" x2="0" y2="-38" stroke={SLATE} strokeWidth="2.6" />
        {/* Green & yellow striped rain canopy */}
        <polygon points="-38,-26 2,-46 38,-28 -2,-8" fill={GREEN} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <polygon points="-24,-33 -12,-39 24,-21 12,-15" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
        <polygon points="-38,-26 -2,-8 -2,-2 -38,-20" fill={GREEN_DARK} stroke={INK} strokeWidth="1.4" />
        <polygon points="-2,-8 38,-28 38,-22 -2,-2" fill={COOL} stroke={INK} strokeWidth="1.4" />
        <PropTag y={-52} text="SHELTER" fill={GREEN} color={WHITE} />
      </g>
    );
  }

  if (eventId === 'wrong_direction') {
    const sp = isoToScreen(25.3, 14.7);
    const depth = (25.3 + 14.7).toFixed(2);
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`} pointerEvents="none">
        <ellipse rx="11" ry="5.5" fill={SHADOW} opacity="0.75" />
        <g className="iso-idle">
          {/* Legs */}
          <rect x="-4.5" y="-14" width="4" height="14" rx="1.6" fill={SLATE} stroke={INK} strokeWidth="1.2" />
          <rect x="0.5" y="-14" width="4" height="14" rx="1.6" fill={SLATE} stroke={INK} strokeWidth="1.2" />
          {/* Kurta torso */}
          <rect x="-8" y="-32" width="16" height="20" rx="4" fill={WHITE} stroke={INK} strokeWidth="1.8" />
          <rect x="-3" y="-31" width="6" height="14" fill={YELLOW} opacity="0.4" />
          {/* Confident outstretched arm pointing left */}
          <line x1="-8" y1="-26" x2="-24" y2="-30" stroke="#D9A77F" strokeWidth="4" strokeLinecap="round" />
          <line x1="-8" y1="-26" x2="-24" y2="-30" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="-25" cy="-30.5" r="2.2" fill="#D9A77F" stroke={INK} strokeWidth="1.1" />
          {/* Head, moustache & glasses */}
          <circle cx="0" cy="-41" r="8.2" fill="#D9A77F" stroke={INK} strokeWidth="1.8" />
          <path d="M -8 -43 Q 0 -52 8 -43 Z" fill="#D1D5DB" stroke={INK} strokeWidth="1.2" />
          <circle cx="-3" cy="-41" r="2.7" fill="none" stroke={INK} strokeWidth="1.1" />
          <path d="M -5 -37 Q -1.5 -38.5 2 -36.5" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
        {/* Directional suggestion bubble */}
        <g transform="translate(-26, -64)">
          <rect x="-36" y="-10" width="72" height="16" rx="5" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
          <polygon points="10,6 18,6 16,12" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
          <text textAnchor="middle" y="1" fontSize="7" fontWeight="900" fill={INK}>
            ← FAST WAY!
          </text>
        </g>
      </g>
    );
  }

  if (eventId === 'crossing_jam') {
    return (
      <>
        {CROSSING_JAM_QUEUE.map((item, idx) => {
          const sp = isoToScreen(item.x, item.y);
          const depth = (item.x + item.y).toFixed(2);
          return (
            <g
              key={item.id}
              data-depth={depth}
              transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}
              pointerEvents="none"
            >
              {item.kind === 'auto' ? (
                <>
                  <VehicleSprite kind="own" />
                  <circle cx="-18" cy="-10" r="2.6" fill={BRICK} className="crossing-lamp" />
                  <g transform="translate(0, -52)">
                    <rect x="-30" y="-9" width="60" height="15" rx="4" fill={WHITE} stroke={INK} strokeWidth="1.5" />
                    <text textAnchor="middle" y="1.5" fontSize="6.8" fontWeight="900" fill={BRICK}>
                      PEEP! JAM
                    </text>
                  </g>
                </>
              ) : (
                <>
                  <PropArt kind="scooter" color={item.color} />
                  {idx === 1 && <circle cx="-10" cy="-10" r="2.2" fill={BRICK} className="crossing-lamp-alt" />}
                </>
              )}
            </g>
          );
        })}
      </>
    );
  }

  return null;
}

/**
 * Overhead steel-and-cream pedestrian footbridge spanning the railway tracks
 * whenever the rail_crossing complication is active.
 */
export function RailFootbridge({ used }: { used: boolean }) {
  const north = isoToScreen(25.4, 16.4);
  const south = isoToScreen(26.6, 21.8);
  const dx = south.x - north.x;
  const dy = south.y - north.y;
  const deckColor = used ? GREEN : COOL;
  const railColor = used ? YELLOW : INK;
  return (
    <g pointerEvents="none">
      {/* Ground shadows under bridge deck */}
      <line
        x1={north.x}
        y1={north.y}
        x2={south.x}
        y2={south.y}
        stroke={INK}
        strokeWidth="20"
        strokeLinecap="round"
        opacity="0.16"
      />
      {/* Support pillars */}
      <rect x={north.x - 10} y={north.y - 42} width="5" height="44" fill={SLATE} stroke={INK} strokeWidth="1.5" />
      <rect x={north.x + 5} y={north.y - 42} width="5" height="44" fill={SLATE} stroke={INK} strokeWidth="1.5" />
      <rect x={south.x - 10} y={south.y - 42} width="5" height="44" fill={SLATE} stroke={INK} strokeWidth="1.5" />
      <rect x={south.x + 5} y={south.y - 42} width="5" height="44" fill={SLATE} stroke={INK} strokeWidth="1.5" />
      {/* North & South entry stair ramps */}
      <polygon
        points={`${north.x - 24},${north.y - 6} ${north.x - 4},${north.y - 40} ${north.x + 8},${north.y - 36} ${north.x - 12},${north.y - 2}`}
        fill={OFF}
        stroke={INK}
        strokeWidth="1.6"
      />
      <polygon
        points={`${south.x + 24},${south.y + 4} ${south.x + 4},${south.y - 36} ${south.x - 8},${south.y - 40} ${south.x + 12},${south.y}`}
        fill={OFF}
        stroke={INK}
        strokeWidth="1.6"
      />
      {/* Elevated steel deck slab */}
      <polygon
        points={`${north.x - 12},${north.y - 42} ${north.x + 12},${north.y - 36} ${south.x + 12},${south.y - 36} ${south.x - 12},${south.y - 42}`}
        fill={deckColor}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Twin side handrails */}
      <line x1={north.x - 12} y1={north.y - 52} x2={south.x - 12} y2={south.y - 52} stroke={railColor} strokeWidth="2.4" strokeLinecap="round" />
      <line x1={north.x + 12} y1={north.y - 46} x2={south.x + 12} y2={south.y - 46} stroke={railColor} strokeWidth="2.4" strokeLinecap="round" />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const px = north.x + dx * t;
        const py = north.y + dy * t;
        return (
          <g key={t}>
            <line x1={px - 12} y1={py - 42} x2={px - 12} y2={py - 52} stroke={INK} strokeWidth="1.6" />
            <line x1={px + 12} y1={py - 36} x2={px + 12} y2={py - 46} stroke={INK} strokeWidth="1.6" />
          </g>
        );
      })}
      <PropTag
        x={(north.x + south.x) / 2}
        y={(north.y + south.y) / 2 - 58}
        text={used ? 'FOOTBRIDGE · USED' : 'FOOTBRIDGE'}
        fill={used ? GREEN : COOL_DARK}
        color={used ? WHITE : INK}
      />
    </g>
  );
}

