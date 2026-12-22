import { TransportId } from '../../game/state';
import { IsoBoxPolygons, isoToScreen } from './iso';
import { BuildingSpec, PhaseBlockerSpec, PropKind, WorldNpcSpec } from './layout';

// Strictly anchored to the 5-color palette:
// #FFF4DC cream | #F4B400 auto-yellow | #1F7A4D auto-green | #B5472F brick | #222831 ink
const CREAM = '#FFF4DC';
const YELLOW = '#F4B400';
const GREEN = '#1F7A4D';
const BRICK = '#B5472F';
const INK = '#222831';

/** Projected 2:1 iso windows on left & right walls */
function renderWindows(b: BuildingSpec) {
  if (b.kind === 'wall' || b.kind === 'stand' || b.kind === 'tapri') return null;
  const cols = Math.max(1, Math.min(3, Math.floor(b.w * 0.85)));
  const rows = b.h >= 64 ? 3 : b.h >= 46 ? 2 : 1;
  const els: React.ReactElement[] = [];

  for (let r = 0; r < rows; r += 1) {
    const zBase = 12 + r * 19;
    if (zBase + 13 > b.h) continue;
    for (let c = 0; c < cols; c += 1) {
      const fx0 = 0.14 + (c / cols) * 0.72;
      const fx1 = fx0 + 0.44 / cols;
      const a = isoToScreen(b.x + b.w * fx0, b.y + b.d);
      const bPt = isoToScreen(b.x + b.w * fx1, b.y + b.d);
      const pts = `${a.x.toFixed(1)},${(a.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase - 11).toFixed(1)} ${a.x.toFixed(1)},${(a.y - zBase - 11).toFixed(1)}`;
      els.push(
        <polygon
          key={`wl-${r}-${c}`}
          points={pts}
          fill={b.kind === 'hospital' ? '#DCEBF2' : r === 0 && c === 0 ? YELLOW : '#3A4654'}
          stroke={INK}
          strokeWidth="1.2"
        />,
      );
    }
  }

  const rCols = Math.max(1, Math.min(2, Math.floor(b.d * 0.8)));
  for (let c = 0; c < rCols; c += 1) {
    const fy0 = 0.2 + (c / rCols) * 0.62;
    const fy1 = fy0 + 0.34 / rCols;
    const a = isoToScreen(b.x + b.w, b.y + b.d * fy0);
    const bPt = isoToScreen(b.x + b.w, b.y + b.d * fy1);
    const zBase = b.h >= 60 ? 28 : 16;
    const pts = `${a.x.toFixed(1)},${(a.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase - 11).toFixed(1)} ${a.x.toFixed(1)},${(a.y - zBase - 11).toFixed(1)}`;
    els.push(
      <polygon key={`wr-${c}`} points={pts} fill="#2D3744" stroke={INK} strokeWidth="1.1" />,
    );
  }
  return els;
}

/** Striped shop/tapri awning matching landmark asset sheet */
function renderStripedAwning(b: BuildingSpec) {
  if (!b.awning || b.kind === 'wall' || b.kind === 'college' || b.kind === 'hospital') return null;
  const a = isoToScreen(b.x + 0.12, b.y + b.d);
  const c = isoToScreen(b.x + b.w - 0.12, b.y + b.d);
  const dropY = 10;
  const outX = -9;
  const outY = 6;
  const topY = b.kind === 'tapri' ? 24 : 21;
  const pts = `${a.x.toFixed(1)},${(a.y - topY).toFixed(1)} ${c.x.toFixed(1)},${(c.y - topY).toFixed(1)} ${(c.x + outX).toFixed(1)},${(c.y - topY + dropY + outY).toFixed(1)} ${(a.x + outX).toFixed(1)},${(a.y - topY + dropY + outY).toFixed(1)}`;
  const stripes = [0.2, 0.4, 0.6, 0.8];
  return (
    <g>
      <polygon points={pts} fill={b.awning} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {stripes.map((t, i) => {
        const sx = a.x + (c.x - a.x) * t;
        const sy = a.y + (c.y - a.y) * t - topY;
        return (
          <line
            key={i}
            x1={sx.toFixed(1)}
            y1={sy.toFixed(1)}
            x2={(sx + outX).toFixed(1)}
            y2={(sy + dropY + outY).toFixed(1)}
            stroke={i % 2 === 0 ? YELLOW : CREAM}
            strokeWidth="2.8"
            opacity="0.82"
          />
        );
      })}
    </g>
  );
}

export function IsoBuilding({
  building,
  poly,
}: {
  building: BuildingSpec;
  poly: IsoBoxPolygons;
}) {
  // Special curved yellow/green shelter for Auto Stand & Bus Stop
  if (building.kind === 'stand') {
    const p = poly.baseCenter;
    return (
      <g data-depth={poly.depth.toFixed(2)}>
        <polygon points={poly.shadow} fill={INK} opacity="0.16" />
        {/* Concrete platform */}
        <polygon points={poly.left} fill="#D5CCB8" stroke={INK} strokeWidth="1.8" />
        <polygon points={poly.right} fill="#BFB59F" stroke={INK} strokeWidth="1.8" />
        {/* Support pillars */}
        <line x1={p.x - 42} y1={p.y + 8} x2={p.x - 42} y2={p.y - 26} stroke={INK} strokeWidth="3.5" />
        <line x1={p.x + 28} y1={p.y - 12} x2={p.x + 28} y2={p.y - 44} stroke={INK} strokeWidth="3.5" />
        <line x1={p.x + 42} y1={p.y + 4} x2={p.x + 42} y2={p.y - 28} stroke={INK} strokeWidth="3.5" />
        {/* Curved yellow-green striped shelter roof */}
        <path
          d={`M ${p.x - 52} ${p.y - 24} Q ${p.x - 16} ${p.y - 44} ${p.x + 38} ${p.y - 46} L ${p.x + 54} ${p.y - 26} Q ${p.x + 4} ${p.y - 24} ${p.x - 36} ${p.y - 10} Z`}
          fill={YELLOW}
          stroke={INK}
          strokeWidth="2"
        />
        {[-28, -8, 12, 30].map((off, idx) => (
          <path
            key={idx}
            d={`M ${p.x + off} ${p.y - 36 - idx * 2} Q ${p.x + off + 8} ${p.y - 28} ${p.x + off + 14} ${p.y - 20}`}
            stroke={GREEN}
            strokeWidth="6.5"
            fill="none"
            opacity="0.85"
          />
        ))}
        {/* Signboard */}
        <g transform={`translate(${p.x.toFixed(1)}, ${(p.y - 54).toFixed(1)})`}>
          <rect x="-40" y="-9" width="80" height="14" rx="3" fill={INK} />
          <text textAnchor="middle" y="1" fontSize="8" fontWeight="800" fill={CREAM}>
            AUTO STAND · BUS
          </text>
        </g>
      </g>
    );
  }

  const doorA = isoToScreen(building.x + building.w * 0.42, building.y + building.d);
  const doorB = isoToScreen(building.x + building.w * 0.68, building.y + building.d);
  const doorPts = `${doorA.x.toFixed(1)},${doorA.y.toFixed(1)} ${doorB.x.toFixed(1)},${doorB.y.toFixed(1)} ${doorB.x.toFixed(1)},${(doorB.y - 16).toFixed(1)} ${doorA.x.toFixed(1)},${(doorA.y - 16).toFixed(1)}`;

  return (
    <g data-depth={poly.depth.toFixed(2)}>
      <polygon points={poly.shadow} fill={INK} opacity="0.18" />
      <polygon points={poly.left} fill={building.left} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.right} fill={building.right} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.top} fill={building.roof} stroke={INK} strokeWidth="2" strokeLinejoin="round" />

      {/* Roof parapet border */}
      <polygon
        points={poly.top}
        fill="none"
        stroke={INK}
        strokeWidth="1.2"
        opacity="0.28"
        transform="scale(0.88)"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />

      {building.kind !== 'wall' && (
        <polygon points={doorPts} fill="#4D3528" stroke={INK} strokeWidth="1.2" />
      )}

      {renderWindows(building)}
      {renderStripedAwning(building)}

      {/* Home & corner shop rooftop water tank */}
      {(building.kind === 'home' || building.kind === 'corner_shop') && (
        <g transform={`translate(${(poly.topCenter.x + 14).toFixed(1)}, ${(poly.topCenter.y - 6).toFixed(1)})`}>
          <ellipse cx="0" cy="4" rx="9" ry="4" fill={INK} opacity="0.2" />
          <rect x="-8" y="-12" width="16" height="16" rx="3" fill={INK} stroke={CREAM} strokeWidth="1" />
          <ellipse cx="0" cy="-12" rx="8" ry="3.5" fill="#3B424D" stroke={INK} strokeWidth="1.2" />
        </g>
      )}

      {/* Hospital red cross emblem */}
      {building.kind === 'hospital' && (
        <g transform={`translate(${poly.topCenter.x.toFixed(1)}, ${(poly.topCenter.y + 8).toFixed(1)})`}>
          <rect x="-12" y="-12" width="24" height="24" rx="3" fill={CREAM} stroke={INK} strokeWidth="1.5" />
          <rect x="-8" y="-3" width="16" height="6" fill={BRICK} />
          <rect x="-3" y="-8" width="6" height="16" fill={BRICK} />
        </g>
      )}

      {/* Chai Tapri corrugated metal roof ridges */}
      {building.kind === 'tapri' && (
        <g opacity="0.35">
          <line x1={poly.topCenter.x - 24} y1={poly.topCenter.y - 4} x2={poly.topCenter.x + 18} y2={poly.topCenter.y + 12} stroke={CREAM} strokeWidth="2" />
          <line x1={poly.topCenter.x - 16} y1={poly.topCenter.y - 10} x2={poly.topCenter.x + 26} y2={poly.topCenter.y + 6} stroke={CREAM} strokeWidth="2" />
        </g>
      )}

      {/* Signboard */}
      {building.label && (
        <g transform={`translate(${poly.topCenter.x.toFixed(1)}, ${(poly.topCenter.y - (building.kind === 'hospital' ? 20 : 12)).toFixed(1)})`}>
          <rect
            x={-(building.label.length * 3.5 + 7)}
            y="-10"
            width={building.label.length * 7 + 14}
            height="14"
            rx="3"
            fill={INK}
          />
          <text textAnchor="middle" y="0" fontSize="8" fontWeight="800" fill={CREAM}>
            {building.label}
          </text>
        </g>
      )}
    </g>
  );
}

/** Multi-cube 2.5D isometric neem/small tree matching reference sheet */
function renderBlockyTree(big: boolean) {
  const s = big ? 1.0 : 0.78;
  const cube = (cx: number, cy: number, size: number) => (
    <g transform={`translate(${cx}, ${cy})`}>
      <polygon
        points={`0,${-size} ${size * 1.15},${-size * 0.45} 0,${size * 0.1} ${-size * 1.15},${-size * 0.45}`}
        fill="#399E67"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={`${-size * 1.15},${-size * 0.45} 0,${size * 0.1} 0,${size * 1.0} ${-size * 1.15},${size * 0.45}`}
        fill={GREEN}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={`0,${size * 0.1} ${size * 1.15},${-size * 0.45} ${size * 1.15},${size * 0.45} 0,${size * 1.0}`}
        fill="#145736"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </g>
  );

  return (
    <g transform={`scale(${s})`}>
      <ellipse rx="22" ry="10" fill={INK} opacity="0.18" />
      <g className="tree-sway">
        {/* Trunk */}
        <rect x="-4.5" y="-28" width="9" height="28" rx="1.5" fill="#6E4B32" stroke={INK} strokeWidth="1.6" />
        {/* Layered blocky canopy */}
        {cube(-13, -34, 12)}
        {cube(13, -32, 11)}
        {cube(0, -40, 14)}
        {cube(0, -54, 10)}
      </g>
    </g>
  );
}

export function StreetProp({ kind, x, y, color }: { kind: PropKind; x: number; y: number; color?: string }) {
  const sp = isoToScreen(x, y);
  const depth = (x + y).toFixed(2);

  if (kind === 'neem_tree' || kind === 'small_tree') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        {renderBlockyTree(kind === 'neem_tree')}
      </g>
    );
  }

  if (kind === 'pole') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="6" ry="3" fill={INK} opacity="0.2" />
        <rect x="-2.5" y="-78" width="5" height="78" fill="#D5CCB8" stroke={INK} strokeWidth="1.4" />
        <rect x="-6" y="-52" width="12" height="14" rx="1" fill="#6B7280" stroke={INK} strokeWidth="1.2" />
        <line x1="-14" y1="-72" x2="14" y2="-72" stroke="#5C4033" strokeWidth="3" />
        <line x1="-12" y1="-64" x2="12" y2="-64" stroke="#5C4033" strokeWidth="2.5" />
        <circle cx="-11" cy="-74" r="2" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
        <circle cx="11" cy="-74" r="2" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
      </g>
    );
  }

  if (kind === 'street_lamp') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="5" ry="2.5" fill={INK} opacity="0.2" />
        <rect x="-2" y="-56" width="4" height="56" fill="#4B5563" stroke={INK} strokeWidth="1.3" />
        <path d="M 0 -54 Q 10 -60 14 -50" fill="none" stroke={INK} strokeWidth="2.2" />
        <polygon points="10,-50 18,-50 16,-42 12,-42" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      </g>
    );
  }

  if (kind === 'scooter') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="14" ry="6" fill={INK} opacity="0.2" />
        <circle cx="-8" cy="-3" r="4.5" fill={INK} />
        <circle cx="9" cy="-3" r="4.5" fill={INK} />
        <path d="M -11 -7 Q -6 -16 3 -14 L 11 -9 L 11 -5 L -11 -5 Z" fill={color ?? GREEN} stroke={INK} strokeWidth="1.6" />
        <line x1="8" y1="-12" x2="12" y2="-21" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="8" y1="-21" x2="15" y2="-21" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === 'parked_auto') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <VehicleSprite kind="own" />
      </g>
    );
  }

  if (kind === 'cow_resting' || kind === 'cow_standing') {
    const standing = kind === 'cow_standing';
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="18" ry="8" fill={INK} opacity="0.18" />
        {standing && (
          <>
            <line x1="-8" y1="-10" x2="-8" y2="0" stroke={CREAM} strokeWidth="3.5" />
            <line x1="-8" y1="-10" x2="-8" y2="0" stroke={INK} strokeWidth="1.2" />
            <line x1="6" y1="-10" x2="6" y2="0" stroke={CREAM} strokeWidth="3.5" />
            <line x1="6" y1="-10" x2="6" y2="0" stroke={INK} strokeWidth="1.2" />
          </>
        )}
        <g transform={standing ? 'translate(0, -7)' : 'translate(0, 0)'}>
          <ellipse cx="0" cy="-9" rx="15" ry="9" fill={CREAM} stroke={INK} strokeWidth="1.7" />
          <ellipse cx="-6" cy="-10" rx="5.5" ry="4" fill="#D9B99B" />
          <circle cx="14" cy="-13" r="6.5" fill={CREAM} stroke={INK} strokeWidth="1.7" />
          <path d="M 11 -18 L 9 -24 M 16 -18 L 19 -23" stroke="#6E4B32" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="16" cy="-13" r="1.2" fill={INK} />
          <ellipse cx="20" cy="-11" rx="2.8" ry="2.2" fill="#E8B4A0" stroke={INK} strokeWidth="1" />
          <path d="M -14 -10 Q -20 -5 -17 0" fill="none" stroke={INK} strokeWidth="1.4" />
        </g>
      </g>
    );
  }

  if (kind === 'kettle_table') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="15" ry="7" fill={INK} opacity="0.2" />
        <rect x="-13" y="-16" width="26" height="6" rx="1" fill={BRICK} stroke={INK} strokeWidth="1.4" />
        <line x1="-10" y1="-10" x2="-10" y2="0" stroke={INK} strokeWidth="2.4" />
        <line x1="10" y1="-10" x2="10" y2="0" stroke={INK} strokeWidth="2.4" />
        {/* Brass chai kettle */}
        <ellipse cx="0" cy="-22" rx="7" ry="5.5" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
        <path d="M 6 -23 L 12 -27" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M -5 -23 Q -10 -31 0 -31 Q 4 -31 4 -26" fill="none" stroke={INK} strokeWidth="1.6" />
        {/* Glass cups */}
        <rect x="-11" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        <rect x="8" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
      </g>
    );
  }

  if (kind === 'stools') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        {[
          { ox: -10, fill: GREEN },
          { ox: 10, fill: YELLOW },
        ].map((s, i) => (
          <g key={i} transform={`translate(${s.ox}, ${i === 1 ? 4 : 0})`}>
            <polygon points="-7,-12 7,-12 5,-8 -5,-8" fill={s.fill} stroke={INK} strokeWidth="1.3" />
            <rect x="-6" y="-8" width="3" height="8" fill={s.fill} stroke={INK} strokeWidth="1.1" />
            <rect x="3" y="-8" width="3" height="8" fill={s.fill} stroke={INK} strokeWidth="1.1" />
          </g>
        ))}
      </g>
    );
  }

  if (kind === 'bench') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="18" ry="6" fill={INK} opacity="0.16" />
        <rect x="-16" y="-12" width="32" height="5" rx="1" fill="#A06742" stroke={INK} strokeWidth="1.4" />
        <rect x="-16" y="-20" width="32" height="5" rx="1" fill="#A06742" stroke={INK} strokeWidth="1.4" />
        <line x1="-13" y1="-19" x2="-13" y2="0" stroke={INK} strokeWidth="2.4" />
        <line x1="13" y1="-19" x2="13" y2="0" stroke={INK} strokeWidth="2.4" />
      </g>
    );
  }

  if (kind === 'oranges') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse cx="-6" cy="-4" rx="7" ry="5" fill={CREAM} stroke={INK} strokeWidth="1.3" />
        <circle cx="3" cy="-3" r="3" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
        <circle cx="8" cy="-1" r="2.8" fill={BRICK} stroke={INK} strokeWidth="1.1" />
        <circle cx="1" cy="-1" r="2.6" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
      </g>
    );
  }

  if (kind === 'cones') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <TrafficConesCluster />
      </g>
    );
  }

  if (kind === 'signal_lamp') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <rect x="-3" y="-44" width="6" height="44" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
        <line x1="-3" y1="-16" x2="3" y2="-12" stroke={INK} strokeWidth="3" />
        <line x1="-3" y1="-28" x2="3" y2="-24" stroke={INK} strokeWidth="3" />
        {/* X crossbuck */}
        <line x1="-10" y1="-50" x2="10" y2="-36" stroke={CREAM} strokeWidth="4" />
        <line x1="-10" y1="-36" x2="10" y2="-50" stroke={CREAM} strokeWidth="4" />
        <line x1="-10" y1="-50" x2="10" y2="-36" stroke={INK} strokeWidth="1.6" />
        <line x1="-10" y1="-36" x2="10" y2="-50" stroke={INK} strokeWidth="1.6" />
        {/* Blinking red twin lamps */}
        <circle cx="-7" cy="-30" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp" />
        <circle cx="7" cy="-30" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp-alt" />
      </g>
    );
  }

  if (kind === 'barrier_north' || kind === 'barrier_south') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <rect x="-4" y="-24" width="8" height="24" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <g transform={kind === 'barrier_north' ? 'rotate(-16 0 -20)' : 'rotate(16 0 -20)'}>
          <rect x="0" y="-22" width="52" height="6" fill={CREAM} stroke={INK} strokeWidth="1.4" />
          {[8, 22, 36].map((sx) => (
            <line key={sx} x1={sx} y1="-22" x2={sx + 7} y2="-16" stroke={BRICK} strokeWidth="5" />
          ))}
        </g>
      </g>
    );
  }

  // College gate twin brick clock towers + arched iron gate + guard booth
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      {/* Left & Right brick towers */}
      <rect x="-46" y="-76" width="22" height="76" fill={BRICK} stroke={INK} strokeWidth="2" />
      <rect x="24" y="-76" width="22" height="76" fill={BRICK} stroke={INK} strokeWidth="2" />
      {/* Tower caps */}
      <polygon points="-49,-76 -21,-76 -35,-92" fill={BRICK} stroke={INK} strokeWidth="2" />
      <polygon points="21,-76 49,-76 35,-92" fill={BRICK} stroke={INK} strokeWidth="2" />
      {/* Tower clocks */}
      {[-35, 35].map((cx) => (
        <g key={cx} transform={`translate(${cx}, -56)`}>
          <circle r="7" fill={CREAM} stroke={INK} strokeWidth="1.6" />
          <line x1="0" y1="0" x2="0" y2="-4.5" stroke={INK} strokeWidth="1.5" />
          <line x1="0" y1="0" x2="3.5" y2="1" stroke={INK} strokeWidth="1.5" />
        </g>
      ))}
      {/* Center arch */}
      <path d="M -26 -60 Q 0 -86 26 -60 L 26 -46 Q 0 -64 -26 -46 Z" fill={BRICK} stroke={INK} strokeWidth="2" />
      <circle cx="0" cy="-64" r="6" fill={CREAM} stroke={INK} strokeWidth="1.5" />
      <text x="0" y="-49" textAnchor="middle" fontSize="6" fontWeight="800" fill={CREAM}>
        EXAM GATE
      </text>
      {/* Iron gate bars */}
      {[-18, -10, -2, 6, 14].map((bx) => (
        <line key={bx} x1={bx} y1="-44" x2={bx} y2="0" stroke={INK} strokeWidth="2.2" />
      ))}
      {/* Guard booth */}
      <g transform="translate(56, 8)">
        <rect x="-12" y="-26" width="24" height="26" fill={CREAM} stroke={INK} strokeWidth="1.6" />
        <rect x="-14" y="-32" width="28" height="7" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
        <rect x="-6" y="-20" width="12" height="9" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
      </g>
    </g>
  );
}

function TrafficConesCluster() {
  return (
    <g>
      {[-14, 0, 14].map((ox, i) => (
        <g key={ox} transform={`translate(${ox}, ${i === 1 ? 5 : 0})`}>
          <ellipse rx="7" ry="3" fill={INK} opacity="0.2" />
          <polygon points="-5,0 5,0 1.5,-16 -1.5,-16" fill={BRICK} stroke={INK} strokeWidth="1.3" />
          <line x1="-3.5" y1="-6" x2="3.5" y2="-6" stroke={CREAM} strokeWidth="2.5" />
          <line x1="-2.5" y1="-11" x2="2.5" y2="-11" stroke={CREAM} strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

/** Phase-gated road blocker sprite rendered directly across the active road exit */
export function PhaseBlocker({ blocker }: { blocker: PhaseBlockerSpec }) {
  const sp = isoToScreen(blocker.x, blocker.y);
  const depth = (blocker.x + blocker.y + 0.1).toFixed(2);
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      {blocker.kind === 'cow_cones' ? (
        <>
          <TrafficConesCluster />
          <g transform="translate(22, -4) scale(0.85)">
            <ellipse rx="15" ry="6" fill={INK} opacity="0.2" />
            <ellipse cx="0" cy="-7" rx="13" ry="7" fill={CREAM} stroke={INK} strokeWidth="1.6" />
            <circle cx="11" cy="-10" r="5" fill={CREAM} stroke={INK} strokeWidth="1.5" />
          </g>
        </>
      ) : blocker.kind === 'barrier' ? (
        <g>
          <rect x="-26" y="-14" width="52" height="8" rx="1" fill={CREAM} stroke={INK} strokeWidth="1.6" />
          {[-18, -4, 10].map((sx) => (
            <line key={sx} x1={sx} y1="-14" x2={sx + 7} y2="-6" stroke={BRICK} strokeWidth="5" />
          ))}
          <line x1="-20" y1="-6" x2="-20" y2="2" stroke={INK} strokeWidth="2.5" />
          <line x1="20" y1="-6" x2="20" y2="2" stroke={INK} strokeWidth="2.5" />
        </g>
      ) : (
        <TrafficConesCluster />
      )}
      <rect x="-42" y="-34" width="84" height="13" rx="3" fill={INK} opacity="0.88" />
      <text y="-25" textAnchor="middle" fontSize="7" fontWeight="800" fill={YELLOW}>
        {blocker.label}
      </text>
    </g>
  );
}

/** Reference-matched NPC character sprites with signature outfits & props */
export function NpcFigure({ npc }: { npc: WorldNpcSpec }) {
  const sp = isoToScreen(npc.x, npc.y);
  const depth = (npc.x + npc.y).toFixed(2);

  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      <ellipse rx="11" ry="5.5" fill={INK} opacity="0.24" />
      <g className={npc.id === 'kaka' ? 'iso-idle-slow' : 'iso-idle'}>
        <g transform={`scale(${npc.facing}, 1)`}>
          {/* Legs */}
          <rect x="-4.5" y="-14" width="4" height="14" rx="1.6" fill={npc.id === 'rohan' ? '#334155' : '#6E5A44'} stroke={INK} strokeWidth="1.2" />
          <rect x="0.5" y="-14" width="4" height="14" rx="1.6" fill={npc.id === 'rohan' ? '#334155' : '#6E5A44'} stroke={INK} strokeWidth="1.2" />

          {/* Signature hand props */}
          {npc.id === 'kaka' && (
            <>
              <line x1="11" y1="-22" x2="13" y2="0" stroke="#6E4B32" strokeWidth="2.4" strokeLinecap="round" />
              <rect x="-15" y="-16" width="8" height="10" rx="1.5" fill={CREAM} stroke={INK} strokeWidth="1.3" />
            </>
          )}
          {npc.id === 'yadav' && (
            <line x1="12" y1="-34" x2="12" y2="0" stroke="#6E4B32" strokeWidth="2.6" strokeLinecap="round" />
          )}
          {npc.id === 'sharma' && (
            <rect x="9" y="-24" width="5" height="6" rx="1" fill={CREAM} stroke={INK} strokeWidth="1.2" />
          )}

          {/* Torso matching sprite sheet */}
          {npc.id === 'raju' && (
            <>
              <rect x="-8" y="-32" width="16" height="19" rx="4" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
              {/* Green gamcha towel over shoulder */}
              <path d="M -6 -32 L -1 -32 L -3 -16 L -8 -18 Z" fill={GREEN} stroke={INK} strokeWidth="1.1" />
            </>
          )}
          {npc.id === 'rohan' && (
            <>
              <rect x="-8" y="-32" width="16" height="19" rx="4" fill={INK} stroke={INK} strokeWidth="1.8" />
              <rect x="-3" y="-30" width="6" height="16" fill={CREAM} />
            </>
          )}
          {npc.id === 'sharma' && (
            <>
              <rect x="-8" y="-32" width="16" height="19" rx="4" fill={CREAM} stroke={INK} strokeWidth="1.8" />
              {/* Brick apron */}
              <rect x="-6" y="-26" width="12" height="14" rx="2" fill={BRICK} stroke={INK} strokeWidth="1.3" />
            </>
          )}
          {npc.id === 'kaka' && (
            <rect x="-8" y="-32" width="16" height="19" rx="4" fill="#C9A875" stroke={INK} strokeWidth="1.8" />
          )}
          {npc.id === 'yadav' && (
            <>
              <rect x="-8" y="-32" width="16" height="19" rx="4" fill="#9E9768" stroke={INK} strokeWidth="1.8" />
              <rect x="-8" y="-17" width="16" height="3.5" fill={INK} />
              <rect x="-2" y="-17.5" width="4" height="4.5" fill={YELLOW} />
            </>
          )}

          {/* Head */}
          <circle cx="0" cy="-41" r="8.2" fill={npc.id === 'kaka' ? '#E8C5A5' : '#D9A77F'} stroke={INK} strokeWidth="1.8" />

          {/* Hair / hats matching sprite sheet */}
          {npc.id === 'raju' && (
            <>
              <path d="M -9 -44 L 9 -44 L 7 -51 Q 0 -53 -7 -51 Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
              <rect x="-2" y="-45" width="12" height="3" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
            </>
          )}
          {npc.id === 'rohan' && (
            <path d="M -9 -41 Q -7 -53 2 -52 Q 10 -51 9 -40 Q 4 -46 -2 -45 Z" fill={INK} stroke={INK} strokeWidth="1" />
          )}
          {npc.id === 'sharma' && (
            <>
              <path d="M -8 -42 Q -6 -48 -4 -44 M 4 -44 Q 6 -48 8 -42" stroke="#D1D5DB" strokeWidth="3.5" fill="none" />
              <rect x="-1" y="-47" width="2" height="5" fill={BRICK} />
            </>
          )}
          {npc.id === 'kaka' && (
            <path d="M -8.5 -41 Q 0 -52 8.5 -41 Z" fill="#E5E7EB" stroke={INK} strokeWidth="1.2" />
          )}
          {npc.id === 'yadav' && (
            <>
              <path d="M -9 -44 L 9 -44 L 7 -52 Q 0 -54 -7 -52 Z" fill={GREEN} stroke={INK} strokeWidth="1.5" />
              <rect x="-10" y="-45" width="20" height="3" rx="1" fill={INK} />
              <circle cx="0" cy="-48.5" r="2" fill={YELLOW} />
            </>
          )}

          {/* Eyes / glasses / mustache */}
          <circle cx="3" cy="-41" r="1.3" fill={INK} />
          {(npc.id === 'sharma' || npc.id === 'kaka') && (
            <circle cx="3" cy="-41" r="3" fill="none" stroke={INK} strokeWidth="1.1" />
          )}
          {(npc.id === 'raju' || npc.id === 'yadav' || npc.id === 'sharma') && (
            <path d="M -1 -37.5 Q 3 -39.5 6.5 -36.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>

      {/* Crisp name tag */}
      <rect
        x={-(npc.name.length * 3.1 + 7)}
        y="-70"
        width={npc.name.length * 6.2 + 14}
        height="14"
        rx="4"
        fill={CREAM}
        stroke={INK}
        strokeWidth="1.4"
      />
      <text y="-60" textAnchor="middle" fontSize="7.6" fontWeight="800" fill={INK}>
        {npc.name}
      </text>
    </g>
  );
}

/** Reference-matched ambient pedestrian sprite */
export function PedestrianSprite({ variant }: { variant: 1 | 2 }) {
  return (
    <g className="iso-walking">
      <ellipse rx="9" ry="4" fill={INK} opacity="0.2" />
      <g className="iso-leg-a">
        <rect x="-3.5" y="-12" width="3" height="12" rx="1.4" fill={variant === 1 ? '#334155' : CREAM} stroke={INK} strokeWidth="1" />
      </g>
      <g className="iso-leg-b">
        <rect x="0.5" y="-12" width="3" height="12" rx="1.4" fill={variant === 1 ? '#334155' : CREAM} stroke={INK} strokeWidth="1" />
      </g>
      <g className="iso-body">
        <rect
          x="-6.5"
          y="-26"
          width="13"
          height="15"
          rx="3"
          fill={variant === 1 ? BRICK : GREEN}
          stroke={INK}
          strokeWidth="1.5"
        />
        <circle cx="0" cy="-32" r="6" fill="#D9A77F" stroke={INK} strokeWidth="1.5" />
        <path d="M -6 -33 Q 0 -41 6 -33 Z" fill={INK} />
      </g>
    </g>
  );
}

/** Reference-matched vehicles for travel animation & ambient passing traffic */
export function VehicleSprite({ kind }: { kind: TransportId }) {
  if (kind === 'bus') {
    return (
      <g>
        <ellipse rx="30" ry="12" fill={INK} opacity="0.24" />
        <rect x="-28" y="-32" width="56" height="26" rx="4" fill={BRICK} stroke={INK} strokeWidth="2" />
        <rect x="-28" y="-18" width="56" height="6" fill={CREAM} />
        <rect x="-22" y="-29" width="11" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <rect x="-7" y="-29" width="11" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <rect x="8" y="-29" width="14" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <circle cx="-15" cy="-5" r="5" fill={INK} />
        <circle cx="15" cy="-5" r="5" fill={INK} />
      </g>
    );
  }

  if (kind === 'bike') {
    return (
      <g>
        <ellipse rx="18" ry="7" fill={INK} opacity="0.24" />
        <circle cx="-11" cy="-5" r="5.5" fill={INK} />
        <circle cx="11" cy="-5" r="5.5" fill={INK} />
        <path d="M -12 -9 L 0 -17 L 12 -9 L 4 -9 Z" fill={GREEN} stroke={INK} strokeWidth="1.8" />
        <line x1="8" y1="-15" x2="12" y2="-23" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="-1" cy="-31" r="6" fill="#E3B18A" stroke={INK} strokeWidth="1.6" />
        <rect x="-6" y="-25" width="10" height="12" rx="3" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
      </g>
    );
  }

  if (kind === 'walk') {
    return (
      <g className="iso-walking">
        <ellipse rx="12" ry="6" fill={INK} opacity="0.24" />
        <g className="iso-leg-a">
          <rect x="-4" y="-14" width="4" height="14" rx="2" fill="#334155" stroke={INK} strokeWidth="1.1" />
        </g>
        <g className="iso-leg-b">
          <rect x="1" y="-14" width="4" height="14" rx="2" fill="#334155" stroke={INK} strokeWidth="1.1" />
        </g>
        <g className="iso-body">
          <rect x="-12" y="-29" width="6" height="13" rx="2" fill={BRICK} stroke={INK} strokeWidth="1.5" />
          <rect x="-8" y="-30" width="16" height="18" rx="4" fill={CREAM} stroke={INK} strokeWidth="2" />
          <circle cx="0" cy="-39" r="8" fill="#E3B18A" stroke={INK} strokeWidth="2" />
          <path d="M -8 -40 Q 0 -51 8 -40 Z" fill={INK} />
        </g>
      </g>
    );
  }

  // Yellow/green auto-rickshaw
  return (
    <g>
      <ellipse rx="22" ry="9" fill={INK} opacity="0.24" />
      <path d="M -19 -6 L 19 -6 L 17 -18 L -17 -18 Z" fill={GREEN} stroke={INK} strokeWidth="2" />
      <path d="M -19 -17 Q -12 -33 6 -33 L 16 -22 L 17 -17 Z" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <rect x="4" y="-27" width="8" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
      <circle cx="-11" cy="-5" r="4.5" fill={INK} />
      <circle cx="11" cy="-5" r="4.5" fill={INK} />
    </g>
  );
}
