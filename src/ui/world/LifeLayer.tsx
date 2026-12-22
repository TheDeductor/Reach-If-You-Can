import { isoToScreen } from './iso';

const INK = '#222831';
const YELLOW = '#F4B400';
const BRICK = '#B5472F';
const CREAM = '#FFF4DC';

/**
 * Interpolates sky gradient from crisp cool morning (8:10 AM)
 * toward warm golden-amber morning rush (9:30 AM+).
 */
export function getSkyColors(minutes: number): { top: string; bottom: string } {
  const t = Math.max(0, Math.min(1, minutes / 80));
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);

  // Cool sky: #CBE5EE (203,229,238) -> Warm rush: #F7D49C (247,212,156)
  const top = `rgb(${lerp(203, 247)}, ${lerp(229, 212)}, ${lerp(238, 156)})`;
  // Horizon: #FFF4DC (255,244,220) -> Warm amber cream: #FCE2B3 (252,226,179)
  const bottom = `rgb(${lerp(255, 252)}, ${lerp(244, 226)}, ${lerp(220, 179)})`;
  return { top, bottom };
}

/** Rising steam wisps above Sharma ji's chai kettle */
export function ChaiSteam() {
  const sp = isoToScreen(17.0, 30.2);
  return (
    <g transform={`translate(${sp.x.toFixed(1)}, ${(sp.y - 30).toFixed(1)})`} pointerEvents="none">
      <path d="M -3 0 Q -6 -8 -2 -16" fill="none" stroke={CREAM} strokeWidth="2.4" strokeLinecap="round" className="chai-steam-1" />
      <path d="M 1 -2 Q 5 -10 1 -19" fill="none" stroke={CREAM} strokeWidth="2.2" strokeLinecap="round" className="chai-steam-2" />
      <path d="M 5 0 Q 2 -7 6 -14" fill="none" stroke={CREAM} strokeWidth="1.8" strokeLinecap="round" className="chai-steam-3" />
    </g>
  );
}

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
            <ellipse rx="10" ry="4.5" fill="none" stroke={CREAM} strokeWidth="1.3" className="puddle-ripple" />
          </g>
        );
      })}
    </g>
  );
}

/** Festive string lights & triangle bunting pennants during baraat_jam */
export function BaraatLights() {
  const a = isoToScreen(22.6, 14.5);
  const b = isoToScreen(28.0, 17.5);
  const c = isoToScreen(21.5, 19.5);
  const d = isoToScreen(27.2, 22.5);

  const renderString = (p1: { x: number; y: number }, p2: { x: number; y: number }, key: string) => {
    const count = 8;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2 + 16;
    const pathD = `M ${p1.x.toFixed(1)} ${(p1.y - 46).toFixed(1)} Q ${midX.toFixed(1)} ${(midY - 46).toFixed(1)} ${p2.x.toFixed(1)} ${(p2.y - 46).toFixed(1)}`;
    const bulbs = Array.from({ length: count }, (_, idx) => {
      const t = (idx + 1) / (count + 1);
      const x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * midX + t * t * p2.x;
      const y = (1 - t) * (1 - t) * (p1.y - 46) + 2 * (1 - t) * t * (midY - 46) + t * t * (p2.y - 46);
      const fill = idx % 2 === 0 ? YELLOW : BRICK;
      return (
        <g key={`${key}-${idx}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
          <polygon points="-4,0 4,0 0,9" fill={fill} stroke={INK} strokeWidth="0.9" />
          <circle cy="2" r="3" fill={idx % 2 === 0 ? CREAM : YELLOW} className={idx % 2 === 0 ? 'baraat-bulb-a' : 'baraat-bulb-b'} />
        </g>
      );
    });
    return (
      <g key={key}>
        <line x1={p1.x} y1={p1.y} x2={p1.x} y2={p1.y - 46} stroke={INK} strokeWidth="2.5" />
        <line x1={p2.x} y1={p2.y} x2={p2.x} y2={p2.y - 46} stroke={INK} strokeWidth="2.5" />
        <path d={pathD} fill="none" stroke={INK} strokeWidth="1.8" />
        {bulbs}
      </g>
    );
  };

  return (
    <g pointerEvents="none">
      {renderString(a, b, 's1')}
      {renderString(c, d, 's2')}
    </g>
  );
}

