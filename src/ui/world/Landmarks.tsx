import { IsoBoxPolygons, isoToScreen } from './iso';
import { BuildingSpec } from './layout';
import {
  BRICK,
  BRICK_DARK,
  BRICK_LIGHT,
  COOL,
  COOL_DARK,
  COOL_DEEP,
  GLASS,
  GREEN,
  GREEN_DARK,
  INK,
  MIST,
  OFF,
  SHADOW,
  SLATE,
  WHITE,
  WOOD,
  WOOD_DARK,
  YELLOW,
  YELLOW_DARK,
} from './palette';

function SignTag({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * 6.4 + 14;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <rect x={-w / 2} y="-10" width={w} height="15" rx="3" fill={INK} />
      <text textAnchor="middle" y="0.5" fontSize="8" fontWeight="800" fill={WHITE} letterSpacing="0.4">
        {text}
      </text>
    </g>
  );
}

/** 1. HOME — 2-storey cream house, exterior staircase, balcony awning, compound wall + iron gate, water tank */
export function HomeLandmark({ x = 0, y = 0, standalone = false }: { x?: number; y?: number; standalone?: boolean }) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.15)' : undefined}>
      {/* Shadow */}
      <polygon points={`${g(-58, 12)} ${g(18, 42)} ${g(74, 14)} ${g(-4, -18)}`} fill={SHADOW} opacity="0.8" />

      {/* Back compound wall */}
      <polygon points={`${g(-62, -2)} ${g(-2, -32)} ${g(-2, -16)} ${g(-62, 14)}`} fill={COOL} stroke={INK} strokeWidth="1.6" />
      <polygon points={`${g(-2, -32)} ${g(58, -2)} ${g(58, 14)} ${g(-2, -16)}`} fill={OFF} stroke={INK} strokeWidth="1.6" />

      {/* Courtyard floor */}
      <polygon points={`${g(-56, 8)} ${g(-2, -19)} ${g(52, 8)} ${g(-2, 35)}`} fill={MIST} stroke={INK} strokeWidth="1.3" />

      {/* Main 2-storey house block */}
      <polygon points={`${g(-38, 6)} ${g(-2, 24)} ${g(-2, -38)} ${g(-38, -56)}`} fill={OFF} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={`${g(-2, 24)} ${g(36, 5)} ${g(36, -57)} ${g(-2, -38)}`} fill={COOL} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={`${g(-38, -56)} ${g(-2, -74)} ${g(36, -57)} ${g(-2, -38)}`} fill={WHITE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* Brick plinth trim on both street faces */}
      <polygon points={`${g(-38, 6)} ${g(-2, 24)} ${g(-2, 17)} ${g(-38, -1)}`} fill={BRICK} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(-2, 24)} ${g(36, 5)} ${g(36, -2)} ${g(-2, 17)}`} fill={BRICK_DARK} stroke={INK} strokeWidth="1.4" />
      {/* Parapet rim */}
      <polygon points={`${g(-32, -56)} ${g(-2, -70)} ${g(30, -56)} ${g(-2, -42)}`} fill={OFF} stroke={INK} strokeWidth="1.2" opacity="0.7" />

      {/* Exterior side staircase going up left wall */}
      <g stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const sx = -44 + i * 5;
          const sy = 4 - i * 6.5;
          return (
            <polygon
              key={i}
              points={`${g(sx, sy)} ${g(sx + 8, sy + 4)} ${g(sx + 8, sy - 1)} ${g(sx, sy - 5)}`}
              fill={WHITE}
            />
          );
        })}
        <line x1={x - 44} y1={y - 10} x2={x - 16} y2={y - 45} stroke={INK} strokeWidth="2" />
      </g>

      {/* Upper & lower windows (left face) */}
      <polygon points={`${g(-29, -30)} ${g(-13, -22)} ${g(-13, -36)} ${g(-29, -44)}`} fill={GLASS} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(-29, -4)} ${g(-13, 4)} ${g(-13, -10)} ${g(-29, -18)}`} fill={GLASS} stroke={INK} strokeWidth="1.4" />

      {/* Right face balcony + red striped awning + windows */}
      <polygon points={`${g(6, -24)} ${g(26, -34)} ${g(26, -48)} ${g(6, -38)}`} fill={SLATE} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(4, -42)} ${g(28, -54)} ${g(34, -48)} ${g(10, -36)}`} fill={BRICK} stroke={INK} strokeWidth="1.4" />
      <line x1={x + 14} y1={y - 47} x2={x + 20} y2={y - 41} stroke={WHITE} strokeWidth="2.4" />
      <line x1={x + 22} y1={y - 51} x2={x + 28} y2={y - 45} stroke={WHITE} strokeWidth="2.4" />
      {/* Balcony railing */}
      <line x1={x + 6} y1={y - 26} x2={x + 26} y2={y - 36} stroke={INK} strokeWidth="1.6" />
      {[8, 13, 18, 23].map((rx, i) => (
        <line key={i} x1={x + rx} y1={y - 26 - i * 2.5} x2={x + rx} y2={y - 19 - i * 2.5} stroke={INK} strokeWidth="1.2" />
      ))}
      {/* Ground door + window */}
      <polygon points={`${g(7, 17)} ${g(17, 12)} ${g(17, -6)} ${g(7, -1)}`} fill={WOOD_DARK} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(21, 9)} ${g(31, 4)} ${g(31, -8)} ${g(21, -3)}`} fill={GLASS} stroke={INK} strokeWidth="1.3" />

      {/* Rooftop black ribbed water tank */}
      <g transform={`translate(${(x + 2).toFixed(1)}, ${(y - 68).toFixed(1)})`}>
        <ellipse cx="0" cy="4" rx="11" ry="5" fill={INK} opacity="0.22" />
        <rect x="-10" y="-14" width="20" height="18" rx="3" fill={INK} stroke={INK} strokeWidth="1.4" />
        <line x1="-10" y1="-8" x2="10" y2="-8" stroke={SLATE} strokeWidth="1.5" />
        <line x1="-10" y1="-2" x2="10" y2="-2" stroke={SLATE} strokeWidth="1.5" />
        <ellipse cx="0" cy="-14" rx="10" ry="4" fill={SLATE} stroke={INK} strokeWidth="1.3" />
      </g>

      {/* Front compound wall + iron gate */}
      <polygon points={`${g(-62, 14)} ${g(-22, 34)} ${g(-22, 20)} ${g(-62, 0)}`} fill={OFF} stroke={INK} strokeWidth="1.6" />
      <polygon points={`${g(10, 34)} ${g(58, 10)} ${g(58, -4)} ${g(10, 20)}`} fill={COOL} stroke={INK} strokeWidth="1.6" />
      {/* Iron gate bars */}
      {[-16, -10, -4, 2, 8].map((gx, i) => (
        <line key={i} x1={x + gx} y1={y + 34} x2={x + gx} y2={y + 18} stroke={INK} strokeWidth="1.7" />
      ))}
      <line x1={x - 19} y1={y + 20} x2={x + 10} y2={y + 20} stroke={INK} strokeWidth="1.8" />

      {!standalone && <SignTag x={x} y={y - 96} text="HOME" />}
    </g>
  );
}

/** 2. AUTO STAND & BUS STOP — Curved yellow/green striped shelter + bench + sign + auto bay */
export function AutoStandLandmark({ x = 0, y = 0, standalone = false }: { x?: number; y?: number; standalone?: boolean }) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.1)' : undefined}>
      {/* Concrete platform */}
      <polygon points={`${g(-66, 12)} ${g(-10, 40)} ${g(14, 28)} ${g(-42, 0)}`} fill={MIST} stroke={INK} strokeWidth="1.8" />
      <polygon points={`${g(-66, 12)} ${g(-10, 40)} ${g(-10, 46)} ${g(-66, 18)}`} fill={COOL_DARK} stroke={INK} strokeWidth="1.6" />
      <polygon points={`${g(-10, 40)} ${g(14, 28)} ${g(14, 34)} ${g(-10, 46)}`} fill={COOL} stroke={INK} strokeWidth="1.6" />

      {/* Wooden slatted bench under shelter */}
      <polygon points={`${g(-42, 16)} ${g(-12, 31)} ${g(-7, 28)} ${g(-37, 13)}`} fill={WOOD} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(-42, 8)} ${g(-12, 23)} ${g(-12, 15)} ${g(-42, 0)}`} fill={WOOD_DARK} stroke={INK} strokeWidth="1.4" />

      {/* Support pillars */}
      <line x1={x - 50} y1={y + 12} x2={x - 50} y2={y - 24} stroke={SLATE} strokeWidth="3.5" />
      <line x1={x - 8} y1={y + 33} x2={x - 8} y2={y - 4} stroke={SLATE} strokeWidth="3.5" />
      <line x1={x - 36} y1={y + 4} x2={x - 36} y2={y - 30} stroke={SLATE} strokeWidth="3.5" />
      <line x1={x + 6} y1={y + 24} x2={x + 6} y2={y - 12} stroke={SLATE} strokeWidth="3.5" />

      {/* Bus stop sign post */}
      <line x1={x - 60} y1={y + 16} x2={x - 60} y2={y - 18} stroke={INK} strokeWidth="2.5" />
      <rect x={x - 68} y={y - 29} width="16" height="14" rx="2" fill={WHITE} stroke={INK} strokeWidth="1.5" />
      <rect x={x - 66} y={y - 26} width="12" height="5" fill={GREEN} />

      {/* Curved yellow & green striped shelter canopy */}
      <path
        d={`M ${x - 56} ${y - 22} Q ${x - 32} ${y - 48} ${x - 2} ${y - 38} L ${x + 12} ${y - 16} Q ${x - 12} ${y - 10} ${x - 34} ${y + 0} Z`}
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2"
      />
      {[-42, -28, -14, 0].map((off, i) => (
        <path
          key={i}
          d={`M ${x + off} ${y - 36 + i * 2} Q ${x + off + 6} ${y - 24} ${x + off + 10} ${y - 12}`}
          stroke={GREEN}
          strokeWidth="6.5"
          fill="none"
        />
      ))}

      {/* Adjacent green-roofed Auto Parking Bay */}
      <polygon points={`${g(16, 16)} ${g(62, -6)} ${g(82, 4)} ${g(36, 26)}`} fill={SLATE} opacity="0.72" stroke={INK} strokeWidth="1.2" />
      <line x1={x + 34} y1={y + 10} x2={x + 48} y2={y + 17} stroke={WHITE} strokeWidth="2" />
      <line x1={x + 50} y1={y + 2} x2={x + 64} y2={y + 9} stroke={WHITE} strokeWidth="2" />
      <line x1={x + 22} y1={y + 12} x2={x + 22} y2={y - 20} stroke={SLATE} strokeWidth="3" />
      <line x1={x + 64} y1={y - 8} x2={x + 64} y2={y - 36} stroke={SLATE} strokeWidth="3" />
      <line x1={x + 40} y1={y + 20} x2={x + 40} y2={y - 12} stroke={SLATE} strokeWidth="3" />
      <polygon points={`${g(18, -22)} ${g(62, -42)} ${g(82, -32)} ${g(38, -12)}`} fill={GREEN} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(18, -22)} ${g(38, -12)} ${g(38, -7)} ${g(18, -17)}`} fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <polygon points={`${g(38, -12)} ${g(82, -32)} ${g(82, -27)} ${g(38, -7)}`} fill={YELLOW_DARK} stroke={INK} strokeWidth="1.5" />

      {!standalone && <SignTag x={x - 14} y={y - 58} text="AUTO STAND · BUS" />}
    </g>
  );
}

/** 3. RAIL CROSSING — Signal cabin + diagonal railway tracks + crossbuck lamp + striped barrier arms */
export function RailCrossingCabin({ x = 0, y = 0, standalone = false }: { x?: number; y?: number; standalone?: boolean }) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.1)' : undefined}>
      {/* Diagonal track bed when shown standalone */}
      {standalone && (
        <g>
          <polygon points={`${g(-70, 26)} ${g(58, -36)} ${g(74, -26)} ${g(-54, 36)}`} fill={COOL_DEEP} stroke={INK} strokeWidth="1.2" opacity="0.55" />
          <line x1={x - 64} y1={y + 28} x2={x + 64} y2={y - 34} stroke={SLATE} strokeWidth="5" />
          <line x1={x - 54} y1={y + 34} x2={x + 74} y2={y - 28} stroke={SLATE} strokeWidth="5" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
            const tx = x - 58 + i * 13;
            const ty = y + 30 - i * 6.3;
            return <line key={i} x1={tx - 6} y1={ty - 3} x2={tx + 8} y2={ty + 5} stroke="#5C4033" strokeWidth="4" />;
          })}
        </g>
      )}

      {/* Signalman cabin */}
      <g transform={standalone ? 'translate(-22, -20)' : undefined}>
        <polygon points={`${g(-28, 6)} ${g(0, 20)} ${g(28, 6)} ${g(0, -8)}`} fill={SHADOW} opacity="0.8" />
        <polygon points={`${g(-26, 2)} ${g(0, 15)} ${g(0, -18)} ${g(-26, -31)}`} fill={OFF} stroke={INK} strokeWidth="2" />
        <polygon points={`${g(0, 15)} ${g(26, 2)} ${g(26, -31)} ${g(0, -18)}`} fill={COOL} stroke={INK} strokeWidth="2" />
        {/* Brick trim base */}
        <polygon points={`${g(-26, 2)} ${g(0, 15)} ${g(0, 7)} ${g(-26, -6)}`} fill={BRICK} stroke={INK} strokeWidth="1.4" />
        <polygon points={`${g(0, 15)} ${g(26, 2)} ${g(26, -6)} ${g(0, 7)}`} fill={BRICK_DARK} stroke={INK} strokeWidth="1.4" />
        {/* Flat slate roof */}
        <polygon points={`${g(-30, -32)} ${g(0, -47)} ${g(30, -32)} ${g(0, -17)}`} fill={SLATE} stroke={INK} strokeWidth="2" />
        <polygon points={`${g(-30, -32)} ${g(0, -17)} ${g(0, -12)} ${g(-30, -27)}`} fill={INK} />
        {/* Window & door */}
        <polygon points={`${g(-20, -12)} ${g(-6, -5)} ${g(-6, -16)} ${g(-20, -23)}`} fill={GLASS} stroke={INK} strokeWidth="1.3" />
        <polygon points={`${g(8, 8)} ${g(18, 3)} ${g(18, -14)} ${g(8, -9)}`} fill={WOOD_DARK} stroke={INK} strokeWidth="1.4" />
      </g>

      {standalone && (
        <>
          {/* Crossbuck signal lamp */}
          <g transform={`translate(${(x + 28).toFixed(1)}, ${(y - 26).toFixed(1)})`}>
            <rect x="-3" y="-36" width="6" height="44" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
            <line x1="-10" y1="-44" x2="10" y2="-30" stroke={WHITE} strokeWidth="4" />
            <line x1="-10" y1="-30" x2="10" y2="-44" stroke={WHITE} strokeWidth="4" />
            <line x1="-10" y1="-44" x2="10" y2="-30" stroke={INK} strokeWidth="1.5" />
            <line x1="-10" y1="-30" x2="10" y2="-44" stroke={INK} strokeWidth="1.5" />
            <circle cx="-7" cy="-24" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp" />
            <circle cx="7" cy="-24" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp-alt" />
          </g>
          {/* Striped barrier arms */}
          <g transform={`translate(${(x - 42).toFixed(1)}, ${(y + 18).toFixed(1)})`}>
            <rect x="-4" y="-22" width="8" height="24" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
            <g transform="rotate(-22 0 -18)">
              <rect x="0" y="-21" width="44" height="6" fill={WHITE} stroke={INK} strokeWidth="1.4" />
              {[7, 20, 33].map((sx) => (
                <line key={sx} x1={sx} y1="-21" x2={sx + 6} y2="-15" stroke={BRICK} strokeWidth="4.5" />
              ))}
            </g>
          </g>
        </>
      )}

      {!standalone && <SignTag x={x} y={y - 54} text="CROSSING" />}
    </g>
  );
}

/** 4. CHAI TAPRI — Corrugated roof, green awnings, brick counter, kettle, glass cups & jars, stools */
export function ChaiTapriLandmark({ x = 0, y = 0, standalone = false }: { x?: number; y?: number; standalone?: boolean }) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.18)' : undefined}>
      <polygon points={`${g(-42, 12)} ${g(6, 36)} ${g(48, 15)} ${g(0, -9)}`} fill={SHADOW} opacity="0.8" />

      {/* Back dark interior */}
      <polygon points={`${g(-32, -2)} ${g(0, -18)} ${g(32, -2)} ${g(32, -32)} ${g(0, -48)} ${g(-32, -32)}`} fill={SLATE} stroke={INK} strokeWidth="1.8" />

      {/* Brick vertical-slat counter */}
      <polygon points={`${g(-34, 8)} ${g(0, 25)} ${g(0, 0)} ${g(-34, -17)}`} fill={BRICK} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(0, 25)} ${g(34, 8)} ${g(34, -17)} ${g(0, 0)}`} fill={BRICK_DARK} stroke={INK} strokeWidth="2" />
      {/* Counter top slab */}
      <polygon points={`${g(-36, -18)} ${g(0, -36)} ${g(36, -18)} ${g(0, 0)}`} fill={COOL} stroke={INK} strokeWidth="1.6" />

      {/* Biscuit jars & glasses on counter */}
      <rect x={x - 16} y={y - 18} width="6" height="8" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1" />
      <rect x={x - 8} y={y - 14} width="5" height="7" rx="1" fill={WHITE} stroke={INK} strokeWidth="1" />
      <rect x={x + 12} y={y - 16} width="5" height="7" rx="1" fill={GLASS} stroke={INK} strokeWidth="1" />
      {/* Brass kettle */}
      <ellipse cx={x + 2} cy={y - 13} rx="6" ry="5" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
      <path d={`M ${x + 8} ${y - 14} L ${x + 13} ${y - 18}`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />

      {/* Wooden corner posts */}
      <line x1={x - 32} y1={y - 17} x2={x - 32} y2={y - 44} stroke="#5C3D2E" strokeWidth="3.5" />
      <line x1={x + 32} y1={y - 17} x2={x + 32} y2={y - 44} stroke="#5C3D2E" strokeWidth="3.5" />
      <line x1={x} y1={y} x2={x} y2={y - 28} stroke="#5C3D2E" strokeWidth="3.5" />

      {/* Corrugated metal roof */}
      <polygon points={`${g(-40, -40)} ${g(2, -62)} ${g(42, -40)} ${g(0, -18)}`} fill={COOL_DEEP} stroke={INK} strokeWidth="2" />
      {[-24, -12, 0, 12, 24].map((off, i) => (
        <line key={i} x1={x + off - 12} y1={y - 48 + off * 0.3} x2={x + off + 12} y2={y - 34 + off * 0.3} stroke={INK} strokeWidth="1" opacity="0.35" />
      ))}

      {/* Green hinged front & right awnings */}
      <polygon points={`${g(-40, -40)} ${g(0, -20)} ${g(-8, -8)} ${g(-48, -28)}`} fill={GREEN} stroke={INK} strokeWidth="1.8" />
      <polygon points={`${g(0, -20)} ${g(42, -40)} ${g(48, -28)} ${g(8, -8)}`} fill={GREEN_DARK} stroke={INK} strokeWidth="1.8" />

      {/* Standalone plastic stools */}
      {standalone && (
        <>
          <g transform={`translate(${x - 24}, ${y + 24})`}>
            <rect x="-6" y="-10" width="12" height="4" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
            <line x1="-5" y1="-6" x2="-5" y2="2" stroke={YELLOW_DARK} strokeWidth="2.5" />
            <line x1="5" y1="-6" x2="5" y2="2" stroke={YELLOW_DARK} strokeWidth="2.5" />
          </g>
          <g transform={`translate(${x + 22}, ${y + 26})`}>
            <rect x="-6" y="-10" width="12" height="4" fill={GREEN} stroke={INK} strokeWidth="1.3" />
            <line x1="-5" y1="-6" x2="-5" y2="2" stroke={GREEN_DARK} strokeWidth="2.5" />
            <line x1="5" y1="-6" x2="5" y2="2" stroke={GREEN_DARK} strokeWidth="2.5" />
          </g>
        </>
      )}

      {!standalone && <SignTag x={x} y={y - 68} text="SHARMA CHAI" />}
    </g>
  );
}

/** 5. HOSPITAL TURN — 3-storey brick-and-cream building, red cross, glass lobby, ambulance bay, compound wall */
export function HospitalLandmark({ x = 0, y = 0, standalone = false }: { x?: number; y?: number; standalone?: boolean }) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.0)' : undefined}>
      <polygon points={`${g(-66, 18)} ${g(0, 50)} ${g(74, 14)} ${g(0, -18)}`} fill={SHADOW} opacity="0.8" />

      {/* Main 3-storey brick & cream hospital */}
      <polygon points={`${g(-52, 8)} ${g(-2, 33)} ${g(-2, -38)} ${g(-52, -63)}`} fill={BRICK} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(-2, 33)} ${g(50, 7)} ${g(50, -64)} ${g(-2, -38)}`} fill={BRICK_DARK} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(-52, -63)} ${g(-2, -88)} ${g(50, -64)} ${g(-2, -38)}`} fill={WHITE} stroke={INK} strokeWidth="2" />
      {/* Cream roof box */}
      <polygon points={`${g(-20, -68)} ${g(0, -78)} ${g(22, -68)} ${g(2, -58)}`} fill={COOL} stroke={INK} strokeWidth="1.4" />

      {/* White center parapet + Red Cross */}
      <polygon points={`${g(-18, 22)} ${g(18, 22)} ${g(18, -46)} ${g(-18, -46)}`} fill={WHITE} stroke={INK} strokeWidth="1.8" />
      <rect x={x - 10} y={y - 36} width="20" height="6" fill={BRICK} />
      <rect x={x - 3} y={y - 43} width="6" height="20" fill={BRICK} />
      {/* Glass lobby column */}
      <rect x={x - 11} y={y - 14} width="22" height="26" fill={GLASS} stroke={INK} strokeWidth="1.5" />
      <line x1={x} y1={y - 14} x2={x} y2={y + 12} stroke={INK} strokeWidth="1.2" />
      <line x1={x - 11} y1={y - 1} x2={x + 11} y2={y - 1} stroke={INK} strokeWidth="1.2" />

      {/* Left windows (3 floors) */}
      {[0, 1, 2].map((r) => (
        <g key={`hl-${r}`}>
          <polygon points={`${g(-44, -4 - r * 18)} ${g(-32, 2 - r * 18)} ${g(-32, -9 - r * 18)} ${g(-44, -15 - r * 18)}`} fill={GLASS} stroke={INK} strokeWidth="1.2" />
        </g>
      ))}
      {/* Right windows (2 floors) */}
      {[0, 1].map((r) => (
        <g key={`hr-${r}`}>
          <polygon points={`${g(28, -2 - r * 18)} ${g(42, -9 - r * 18)} ${g(42, -20 - r * 18)} ${g(28, -13 - r * 18)}`} fill={GLASS} stroke={INK} strokeWidth="1.2" />
        </g>
      ))}

      {/* Side ambulance canopy bay + mini ambulance */}
      <polygon points={`${g(30, 18)} ${g(58, 4)} ${g(58, -14)} ${g(30, 0)}`} fill={COOL} stroke={INK} strokeWidth="1.5" opacity="0.9" />
      <rect x={x + 34} y={y - 4} width="18" height="12" rx="2" fill={WHITE} stroke={INK} strokeWidth="1.3" />
      <rect x={x + 38} y={y + 0} width="8" height="3" fill={BRICK} />
      <rect x={x + 40.5} y={y - 2.5} width="3" height="8" fill={BRICK} />

      {/* Low cream compound wall */}
      <polygon points={`${g(-58, 18)} ${g(-22, 36)} ${g(-22, 26)} ${g(-58, 8)}`} fill={OFF} stroke={INK} strokeWidth="1.5" />
      <polygon points={`${g(18, 36)} ${g(64, 13)} ${g(64, 3)} ${g(18, 26)}`} fill={COOL} stroke={INK} strokeWidth="1.5" />

      {!standalone && <SignTag x={x} y={y - 96} text="CIVIL HOSPITAL" />}
    </g>
  );
}

/** 6. CORNER SHOP — Chamfered 2-storey shop, yellow/green striped awnings, shutter, crates, water tank */
export function CornerShopLandmark({
  x = 0,
  y = 0,
  standalone = false,
  showSign = true,
}: {
  x?: number;
  y?: number;
  standalone?: boolean;
  showSign?: boolean;
}) {
  const g = (ox: number, oy: number) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`;
  return (
    <g transform={standalone ? 'scale(1.1)' : undefined}>
      <polygon points={`${g(-52, 12)} ${g(0, 38)} ${g(52, 12)} ${g(0, -14)}`} fill={SHADOW} opacity="0.8" />
      <polygon points={`${g(-42, 6)} ${g(-2, 26)} ${g(-2, -32)} ${g(-42, -52)}`} fill={OFF} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(-2, 26)} ${g(42, 4)} ${g(42, -54)} ${g(-2, -32)}`} fill={COOL} stroke={INK} strokeWidth="2" />
      <polygon points={`${g(-42, -52)} ${g(-2, -72)} ${g(42, -54)} ${g(-2, -32)}`} fill={WHITE} stroke={INK} strokeWidth="2" />
      {/* Brick plinth trim on both faces */}
      <polygon points={`${g(-42, 6)} ${g(-2, 26)} ${g(-2, 19)} ${g(-42, -1)}`} fill={BRICK} stroke={INK} strokeWidth="1.4" />
      <polygon points={`${g(-2, 26)} ${g(42, 4)} ${g(42, -3)} ${g(-2, 19)}`} fill={BRICK_DARK} stroke={INK} strokeWidth="1.4" />

      {/* Ground shutter + crate goods */}
      <polygon points={`${g(-30, 12)} ${g(-10, 22)} ${g(-10, 2)} ${g(-30, -8)}`} fill={SLATE} stroke={INK} strokeWidth="1.4" />
      <rect x={x + 6} y={y + 8} width="12" height="9" fill={WOOD} stroke={INK} strokeWidth="1.2" />
      <rect x={x + 20} y={y + 4} width="10" height="8" fill={YELLOW_DARK} stroke={INK} strokeWidth="1.2" />

      {/* Upper windows */}
      <polygon points={`${g(-32, -26)} ${g(-16, -18)} ${g(-16, -32)} ${g(-32, -40)}`} fill={GLASS} stroke={INK} strokeWidth="1.3" />
      <polygon points={`${g(10, -18)} ${g(26, -26)} ${g(26, -40)} ${g(10, -32)}`} fill={GLASS} stroke={INK} strokeWidth="1.3" />

      {/* Yellow/Green striped awnings on BOTH faces */}
      <polygon points={`${g(-44, -14)} ${g(-2, 6)} ${g(-10, 14)} ${g(-52, -6)}`} fill={GREEN} stroke={INK} strokeWidth="1.5" />
      <line x1={x - 32} y1={y - 8} x2={x - 40} y2={y + 0} stroke={YELLOW} strokeWidth="4" />
      <line x1={x - 18} y1={y - 1} x2={x - 26} y2={y + 7} stroke={YELLOW} strokeWidth="4" />

      <polygon points={`${g(-2, 6)} ${g(44, -16)} ${g(50, -8)} ${g(4, 14)}`} fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <line x1={x + 14} y1={y - 2} x2={x + 20} y2={y + 6} stroke={GREEN} strokeWidth="4" />
      <line x1={x + 28} y1={y - 9} x2={x + 34} y2={y - 1} stroke={GREEN} strokeWidth="4" />

      {/* Small water tank */}
      <rect x={x + 8} y={y - 72} width="14" height="12" rx="2" fill={INK} />
      <ellipse cx={x + 15} cy={y - 72} rx="7" ry="3" fill={SLATE} stroke={INK} strokeWidth="1" />

      {!standalone && showSign && <SignTag x={x} y={y - 84} text="CORNER SHOP" />}
    </g>
  );
}

export type CollegeGateState = 'closed' | 'open' | 'locked';

/** 7. COLLEGE GATE — Twin brick clock towers, central arch, iron gate bars, flanking walls, yellow guard booth */
export function CollegeGateLandmark({
  x = 0,
  y = 0,
  standalone = false,
  gateState = 'closed',
}: {
  x?: number;
  y?: number;
  standalone?: boolean;
  gateState?: CollegeGateState;
}) {
  const isOpen = gateState === 'open';
  const isLocked = gateState === 'locked';
  const leafTransition = 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)';
  return (
    <g transform={standalone ? 'scale(1.05)' : undefined}>
      {/* Flanking brick compound walls */}
      <polygon points={`${x - 86},${y + 12} ${x - 44},${y - 8} ${x - 44},${y - 32} ${x - 86},${y - 12}`} fill={BRICK_LIGHT} stroke={INK} strokeWidth="1.8" />
      <polygon points={`${x + 44},${y - 8} ${x + 88},${y + 12} ${x + 88},${y - 12} ${x + 44},${y - 32}`} fill={BRICK_DARK} stroke={INK} strokeWidth="1.8" />

      {/* Twin brick clock towers */}
      <rect x={x - 48} y={y - 84} width="24" height="84" fill={BRICK} stroke={INK} strokeWidth="2" />
      <rect x={x + 24} y={y - 84} width="24" height="84" fill={BRICK} stroke={INK} strokeWidth="2" />
      {/* Tower cream cornices */}
      <rect x={x - 51} y={y - 86} width="30" height="5" fill={WHITE} stroke={INK} strokeWidth="1.5" />
      <rect x={x + 21} y={y - 86} width="30" height="5" fill={WHITE} stroke={INK} strokeWidth="1.5" />
      {/* Pyramid caps */}
      <polygon points={`${x - 50},${y - 86} ${x - 22},${y - 86} ${x - 36},${y - 104}`} fill={BRICK_DARK} stroke={INK} strokeWidth="2" />
      <polygon points={`${x + 22},${y - 86} ${x + 50},${y - 86} ${x + 36},${y - 104}`} fill={BRICK_DARK} stroke={INK} strokeWidth="2" />
      {/* Clocks */}
      {[-36, 36].map((cx) => (
        <g key={cx} transform={`translate(${x + cx}, ${y - 62})`}>
          <circle r="7.5" fill={WHITE} stroke={INK} strokeWidth="1.6" />
          <line x1="0" y1="0" x2="0" y2="-4.5" stroke={INK} strokeWidth="1.5" />
          <line x1="0" y1="0" x2="3.5" y2="1" stroke={INK} strokeWidth="1.5" />
        </g>
      ))}

      {/* Central arch with clock */}
      <path d={`M ${x - 26} ${y - 64} Q ${x} ${y - 92} ${x + 26} ${y - 64} L ${x + 26} ${y - 46} Q ${x} ${y - 68} ${x - 26} ${y - 46} Z`} fill={BRICK} stroke={INK} strokeWidth="2" />
      <circle cx={x} cy={y - 68} r="7" fill={WHITE} stroke={INK} strokeWidth="1.6" />
      <line x1={x} y1={y - 68} x2={x} y2={y - 72.5} stroke={INK} strokeWidth="1.4" />
      <line x1={x} y1={y - 68} x2={x + 3.5} y2={y - 67} stroke={INK} strokeWidth="1.4" />
      {/* Subtle open archway wash when admitted */}
      {isOpen && (
        <path
          d={`M ${x - 24} ${y - 46} Q ${x} ${y - 66} ${x + 24} ${y - 46} L ${x + 24} ${y + 2} L ${x - 24} ${y + 2} Z`}
          fill={GREEN}
          opacity="0.18"
        />
      )}

      {/* Iron gate bars — split left & right leaves hinged at the towers */}
      <g className={isLocked ? 'gate-lock-shake' : undefined}>
        <g transform={`translate(${x - 24}, ${y - 23})`}>
          <g
            style={{
              transform: isOpen ? 'scaleX(0.24) skewY(-9deg)' : 'scaleX(1)',
              transition: leafTransition,
            }}
          >
            <line x1="0" y1="-22" x2="23" y2="-22" stroke={INK} strokeWidth="2.2" />
            <line x1="0" y1="22" x2="23" y2="22" stroke={INK} strokeWidth="2.2" />
            {[4, 11, 18].map((bx) => (
              <line key={bx} x1={bx} y1="-25" x2={bx} y2="25" stroke={INK} strokeWidth="2.1" />
            ))}
          </g>
        </g>
        <g transform={`translate(${x + 24}, ${y - 23})`}>
          <g
            style={{
              transform: isOpen ? 'scaleX(0.24) skewY(9deg)' : 'scaleX(1)',
              transition: leafTransition,
            }}
          >
            <line x1="-23" y1="-22" x2="0" y2="-22" stroke={INK} strokeWidth="2.2" />
            <line x1="-23" y1="22" x2="0" y2="22" stroke={INK} strokeWidth="2.2" />
            {[-23, -16, -9, -3].map((bx) => (
              <line key={bx} x1={bx} y1="-25" x2={bx} y2="25" stroke={INK} strokeWidth="2.1" />
            ))}
          </g>
        </g>
        {/* Padlock + red chain overlay when locked/rejected */}
        {isLocked && (
          <g transform={`translate(${x}, ${y - 22})`}>
            <line x1="-10" y1="-2" x2="10" y2="-2" stroke={BRICK} strokeWidth="3" strokeLinecap="round" />
            <path d="M -4 -5 A 4 4 0 0 1 4 -5" fill="none" stroke={INK} strokeWidth="2.2" />
            <rect x="-6.5" y="-5" width="13" height="11" rx="2" fill={BRICK} stroke={INK} strokeWidth="1.6" />
            <circle cx="0" cy="0.5" r="1.7" fill={WHITE} />
          </g>
        )}
      </g>

      {/* Guard booth */}
      <g transform={`translate(${x + 62}, ${y + 16})`}>
        <rect x="-14" y="-30" width="28" height="30" fill={WHITE} stroke={INK} strokeWidth="1.8" />
        <rect x="-16" y="-37" width="32" height="8" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
        <rect x="-8" y="-23" width="16" height="11" fill={GLASS} stroke={INK} strokeWidth="1.3" />
      </g>

      {!standalone && <SignTag x={x} y={y - 114} text="COLLEGE GATE · 9:30" />}
    </g>
  );
}

/** Generic street building renderer delegating special landmarks to bespoke SVGs */
export function IsoBuilding({
  building,
  poly,
}: {
  building: BuildingSpec;
  poly: IsoBoxPolygons;
}) {
  const c = poly.baseCenter;
  if (building.kind === 'home') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <HomeLandmark x={c.x} y={c.y + 8} />
      </g>
    );
  }
  if (building.kind === 'stand') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <AutoStandLandmark x={c.x} y={c.y + 6} />
      </g>
    );
  }
  if (building.kind === 'crossing_cabin') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <RailCrossingCabin x={c.x} y={c.y} />
      </g>
    );
  }
  if (building.kind === 'tapri') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <ChaiTapriLandmark x={c.x} y={c.y + 4} />
      </g>
    );
  }
  if (building.kind === 'hospital') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <HospitalLandmark x={c.x} y={c.y + 10} />
      </g>
    );
  }
  if (building.kind === 'corner_shop') {
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <CornerShopLandmark x={c.x} y={c.y + 4} showSign={Boolean(building.label)} />
      </g>
    );
  }

  // Default 3-face shaded iso house / exam hall / compound wall
  const doorA = isoToScreen(building.x + building.w * 0.4, building.y + building.d);
  const doorB = isoToScreen(building.x + building.w * 0.66, building.y + building.d);
  const doorPts = `${doorA.x.toFixed(1)},${doorA.y.toFixed(1)} ${doorB.x.toFixed(1)},${doorB.y.toFixed(1)} ${doorB.x.toFixed(1)},${(doorB.y - 16).toFixed(1)} ${doorA.x.toFixed(1)},${(doorA.y - 16).toFixed(1)}`;
  const cols = building.kind === 'wall' ? 0 : Math.max(1, Math.min(3, Math.floor(building.w * 0.75)));

  // Geometry helpers for generic houses: brick plinth, floor bands, parapet, side window.
  const parseFace = (face: string) =>
    face
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number) as [number, number]);
  const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  const leftF = parseFace(poly.left); // [b3, b2, t2, t3]
  const rightF = parseFace(poly.right); // [b2, b1, t1, t2]
  const topF = parseFace(poly.top); // [t0, t1, t2, t3]
  const floorA = mix(leftF[3]!, leftF[0]!, 0.4);
  const floorB = mix(leftF[2]!, leftF[1]!, 0.4);
  const floorC = mix(rightF[3]!, rightF[0]!, 0.4);
  const floorD = mix(rightF[2]!, rightF[1]!, 0.4);
  const plinthPoly = (face: [number, number][], fromTop: number) => {
    const a = mix(face[3]!, face[0]!, fromTop);
    const b = mix(face[2]!, face[1]!, fromTop);
    return `${face[0]!.join(',')} ${face[1]!.join(',')} ${b.join(',')} ${a.join(',')}`;
  };
  const topCenterX = topF.reduce((sum, p) => sum + p[0], 0) / topF.length;
  const topCenterY = topF.reduce((sum, p) => sum + p[1], 0) / topF.length;
  const parapetPts = topF
    .map((p) => `${(topCenterX + (p[0] - topCenterX) * 0.78).toFixed(1)},${(topCenterY + (p[1] - topCenterY) * 0.78).toFixed(1)}`)
    .join(' ');
  const rw0 = isoToScreen(building.x + building.w, building.y + building.d * 0.22);
  const rw1 = isoToScreen(building.x + building.w, building.y + building.d * 0.78);
  const sideWindowPts = `${rw0.x.toFixed(1)},${(rw0.y - 30).toFixed(1)} ${rw1.x.toFixed(1)},${(rw1.y - 30).toFixed(1)} ${rw1.x.toFixed(1)},${(rw1.y - 42).toFixed(1)} ${rw0.x.toFixed(1)},${(rw0.y - 42).toFixed(1)}`;

  return (
    <g data-depth={poly.depth.toFixed(2)}>
      <polygon points={poly.shadow} fill={SHADOW} opacity="0.8" />
      <polygon points={poly.left} fill={building.left} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.right} fill={building.right} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.top} fill={building.roof} stroke={INK} strokeWidth="2" strokeLinejoin="round" />

      {building.kind !== 'wall' && (
        <>
          {/* Brick plinth trim on both street faces */}
          <polygon points={plinthPoly(leftF, 0.84)} fill={BRICK} stroke={INK} strokeWidth="1" />
          <polygon points={plinthPoly(rightF, 0.84)} fill={BRICK_DARK} stroke={INK} strokeWidth="1" />
          {/* Floor separator bands on taller houses */}
          {building.h >= 46 && (
            <>
              <line x1={floorA[0]} y1={floorA[1]} x2={floorB[0]} y2={floorB[1]} stroke={INK} strokeWidth="1.2" opacity="0.28" />
              <line x1={floorC[0]} y1={floorC[1]} x2={floorD[0]} y2={floorD[1]} stroke={INK} strokeWidth="1.2" opacity="0.28" />
            </>
          )}
          {/* Roof parapet outline and side window */}
          <polygon points={parapetPts} fill="none" stroke={INK} strokeWidth="1.2" opacity="0.25" />
          <polygon points={sideWindowPts} fill={GLASS} stroke={INK} strokeWidth="1.2" />
          <polygon points={doorPts} fill={WOOD_DARK} stroke={INK} strokeWidth="1.2" />
          {Array.from({ length: cols }, (_, ci) => {
            const fx0 = 0.14 + (ci / cols) * 0.72;
            const fx1 = fx0 + 0.42 / cols;
            const a = isoToScreen(building.x + building.w * fx0, building.y + building.d);
            const b = isoToScreen(building.x + building.w * fx1, building.y + building.d);
            return (
              <polygon
                key={ci}
                points={`${a.x.toFixed(1)},${(a.y - 28).toFixed(1)} ${b.x.toFixed(1)},${(b.y - 28).toFixed(1)} ${b.x.toFixed(1)},${(b.y - 40).toFixed(1)} ${a.x.toFixed(1)},${(a.y - 40).toFixed(1)}`}
                fill={GLASS}
                stroke={INK}
                strokeWidth="1.2"
              />
            );
          })}
          {building.awning && (
            <polygon
              points={`${isoToScreen(building.x + 0.1, building.y + building.d).x.toFixed(1)},${(isoToScreen(building.x + 0.1, building.y + building.d).y - 20).toFixed(1)} ${isoToScreen(building.x + building.w - 0.1, building.y + building.d).x.toFixed(1)},${(isoToScreen(building.x + building.w - 0.1, building.y + building.d).y - 20).toFixed(1)} ${(isoToScreen(building.x + building.w - 0.1, building.y + building.d).x - 8).toFixed(1)},${(isoToScreen(building.x + building.w - 0.1, building.y + building.d).y - 6).toFixed(1)} ${(isoToScreen(building.x + 0.1, building.y + building.d).x - 8).toFixed(1)},${(isoToScreen(building.x + 0.1, building.y + building.d).y - 6).toFixed(1)}`}
              fill={building.awning}
              stroke={INK}
              strokeWidth="1.4"
            />
          )}
        </>
      )}

      {building.label && <SignTag x={poly.topCenter.x} y={poly.topCenter.y - 12} text={building.label} />}
    </g>
  );
}
