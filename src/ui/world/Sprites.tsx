import { TransportId } from '../../game/state';
import { IsoBoxPolygons, isoToScreen } from './iso';
import { BuildingSpec, PropKind, WorldNpcSpec } from './layout';

const INK = '#222831';

/** Projects a rectangular window quad onto the building's LEFT (south-facing) or RIGHT (east-facing) wall */
function renderWindows(b: BuildingSpec) {
  const cols = Math.max(1, Math.min(3, Math.floor(b.w)));
  const rows = b.h >= 60 ? 2 : 1;
  const elements: React.ReactElement[] = [];

  for (let r = 0; r < rows; r += 1) {
    const zBase = 14 + r * 22;
    for (let c = 0; c < cols; c += 1) {
      const fx0 = 0.25 + (c / cols) * 0.7;
      const fx1 = fx0 + 0.38 / cols;
      const a = isoToScreen(b.x + b.w * fx0, b.y + b.d);
      const bPt = isoToScreen(b.x + b.w * fx1, b.y + b.d);
      const pts = `${a.x.toFixed(1)},${(a.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase - 12).toFixed(1)} ${a.x.toFixed(1)},${(a.y - zBase - 12).toFixed(1)}`;
      elements.push(
        <polygon
          key={`wl-${r}-${c}`}
          points={pts}
          fill={b.kind === 'hospital' ? '#BFDBFE' : r === 0 && c === 0 ? '#FFE694' : '#3B4A5A'}
          stroke={INK}
          strokeWidth="1.1"
          opacity="0.9"
        />,
      );
    }
  }

  // Right face windows (smaller / shaded)
  const rCols = Math.max(1, Math.min(2, Math.floor(b.d)));
  for (let c = 0; c < rCols; c += 1) {
    const fy0 = 0.25 + (c / rCols) * 0.65;
    const fy1 = fy0 + 0.32 / rCols;
    const a = isoToScreen(b.x + b.w, b.y + b.d * fy0);
    const bPt = isoToScreen(b.x + b.w, b.y + b.d * fy1);
    const zBase = b.h >= 60 ? 34 : 18;
    const pts = `${a.x.toFixed(1)},${(a.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase).toFixed(1)} ${bPt.x.toFixed(1)},${(bPt.y - zBase - 11).toFixed(1)} ${a.x.toFixed(1)},${(a.y - zBase - 11).toFixed(1)}`;
    elements.push(
      <polygon
        key={`wr-${c}`}
        points={pts}
        fill="#2C3E50"
        stroke={INK}
        strokeWidth="1"
        opacity="0.85"
      />,
    );
  }
  return elements;
}

function renderAwning(b: BuildingSpec) {
  if (!b.awning) return null;
  const a = isoToScreen(b.x + 0.15, b.y + b.d);
  const c = isoToScreen(b.x + b.w - 0.15, b.y + b.d);
  const dropY = 10;
  const outX = -8;
  const outY = 6;
  const pts = `${a.x.toFixed(1)},${(a.y - 22).toFixed(1)} ${c.x.toFixed(1)},${(c.y - 22).toFixed(1)} ${(c.x + outX).toFixed(1)},${(c.y - 22 + dropY + outY).toFixed(1)} ${(a.x + outX).toFixed(1)},${(a.y - 22 + dropY + outY).toFixed(1)}`;
  return (
    <g>
      <polygon points={pts} fill={b.awning} stroke={INK} strokeWidth="1.5" />
      <line
        x1={(a.x + c.x) / 2}
        y1={(a.y + c.y) / 2 - 22}
        x2={(a.x + c.x) / 2 + outX}
        y2={(a.y + c.y) / 2 - 22 + dropY + outY}
        stroke="#FFF4DC"
        strokeWidth="2"
        opacity="0.65"
      />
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
  const doorA = isoToScreen(building.x + building.w * 0.42, building.y + building.d);
  const doorB = isoToScreen(building.x + building.w * 0.68, building.y + building.d);
  const doorPts = `${doorA.x.toFixed(1)},${doorA.y.toFixed(1)} ${doorB.x.toFixed(1)},${doorB.y.toFixed(1)} ${doorB.x.toFixed(1)},${(doorB.y - 17).toFixed(1)} ${doorA.x.toFixed(1)},${(doorA.y - 17).toFixed(1)}`;

  return (
    <g data-depth={poly.depth.toFixed(2)}>
      <polygon points={poly.shadow} fill={INK} opacity="0.16" />
      <polygon points={poly.left} fill={building.left} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.right} fill={building.right} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={poly.top} fill={building.roof} stroke={INK} strokeWidth="2" strokeLinejoin="round" />

      {/* Parapet inner roof lip */}
      <polygon
        points={poly.top}
        fill="none"
        stroke="#FFF4DC"
        strokeWidth="1.4"
        opacity="0.45"
        transform="scale(0.92)"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />

      {/* Door */}
      <polygon points={doorPts} fill="#5C4033" stroke={INK} strokeWidth="1.2" />

      {/* Shaded wall windows */}
      {renderWindows(building)}

      {/* Awning */}
      {renderAwning(building)}

      {/* Hospital red cross on roof */}
      {building.kind === 'hospital' && (
        <g transform={`translate(${poly.topCenter.x.toFixed(1)}, ${(poly.topCenter.y + 8).toFixed(1)})`}>
          <rect x="-8" y="-3" width="16" height="6" fill="#B5472F" />
          <rect x="-3" y="-8" width="6" height="16" fill="#B5472F" />
        </g>
      )}

      {/* Signboard label */}
      {building.label && (
        <g transform={`translate(${poly.topCenter.x.toFixed(1)}, ${(poly.topCenter.y - (building.kind === 'hospital' ? 14 : 6)).toFixed(1)})`}>
          <rect
            x={-(building.label.length * 3.4 + 6)}
            y="-10"
            width={building.label.length * 6.8 + 12}
            height="14"
            rx="3"
            fill={INK}
            opacity="0.9"
          />
          <text textAnchor="middle" y="0" fontSize="8" fontWeight="800" fill="#FFF4DC">
            {building.label}
          </text>
        </g>
      )}
    </g>
  );
}

export function StreetProp({ kind, x, y, color }: { kind: PropKind; x: number; y: number; color?: string }) {
  const sp = isoToScreen(x, y);
  const depth = (x + y).toFixed(2);

  if (kind === 'tree') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="18" ry="8" fill={INK} opacity="0.18" />
        <g className="tree-sway">
          <rect x="-3.5" y="-26" width="7" height="26" rx="2" fill="#6E4B32" stroke={INK} strokeWidth="1.5" />
          <circle cx="-10" cy="-32" r="13" fill="#17613C" stroke={INK} strokeWidth="1.6" />
          <circle cx="10" cy="-30" r="12" fill="#1F7A4D" stroke={INK} strokeWidth="1.6" />
          <circle cx="0" cy="-42" r="15" fill="#2A935D" stroke={INK} strokeWidth="1.6" />
          <circle cx="-4" cy="-47" r="4.5" fill="#6BC48D" opacity="0.6" />
        </g>
      </g>
    );
  }

  if (kind === 'pole') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="5" ry="2.5" fill={INK} opacity="0.22" />
        <rect x="-2" y="-76" width="4" height="76" fill="#4B5563" stroke={INK} strokeWidth="1.2" />
        <line x1="-12" y1="-70" x2="12" y2="-70" stroke={INK} strokeWidth="2.5" />
        <circle cx="-9" cy="-72" r="2" fill="#F4B400" stroke={INK} strokeWidth="0.9" />
        <circle cx="9" cy="-72" r="2" fill="#F4B400" stroke={INK} strokeWidth="0.9" />
      </g>
    );
  }

  if (kind === 'scooter') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="14" ry="6" fill={INK} opacity="0.2" />
        <circle cx="-8" cy="-3" r="4.5" fill={INK} />
        <circle cx="9" cy="-3" r="4.5" fill={INK} />
        <path d="M -11 -7 Q -6 -16 3 -14 L 11 -9 L 11 -5 L -11 -5 Z" fill={color ?? '#1F7A4D'} stroke={INK} strokeWidth="1.5" />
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

  if (kind === 'cow') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="17" ry="7" fill={INK} opacity="0.18" />
        {/* Resting white Indian cow */}
        <ellipse cx="0" cy="-8" rx="14" ry="8" fill="#FFFDF7" stroke={INK} strokeWidth="1.6" />
        <ellipse cx="-6" cy="-9" rx="5" ry="4" fill="#D4A373" opacity="0.65" />
        <circle cx="13" cy="-12" r="6" fill="#FFFDF7" stroke={INK} strokeWidth="1.6" />
        <path d="M 11 -17 L 9 -22 M 15 -17 L 17 -22" stroke="#8C6D46" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="15" cy="-12" r="1.2" fill={INK} />
        <ellipse cx="18" cy="-10" rx="2.5" ry="2" fill="#E8C2B0" stroke={INK} strokeWidth="1" />
        <path d="M -13 -9 Q -19 -5 -16 0" fill="none" stroke={INK} strokeWidth="1.4" />
      </g>
    );
  }

  if (kind === 'kettle_table') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <ellipse rx="14" ry="6" fill={INK} opacity="0.18" />
        <rect x="-12" y="-16" width="24" height="5" rx="1" fill="#8C5A3C" stroke={INK} strokeWidth="1.3" />
        <line x1="-9" y1="-11" x2="-9" y2="0" stroke="#5C3A21" strokeWidth="2.5" />
        <line x1="9" y1="-11" x2="9" y2="0" stroke="#5C3A21" strokeWidth="2.5" />
        {/* Brass chai kettle */}
        <ellipse cx="0" cy="-21" rx="6" ry="5" fill="#F4B400" stroke={INK} strokeWidth="1.4" />
        <path d="M 5 -22 L 10 -25" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M -5 -22 Q -9 -28 0 -28 Q 4 -28 4 -24" fill="none" stroke={INK} strokeWidth="1.4" />
        {/* Chai glasses */}
        <rect x="-10" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        <rect x="7" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
      </g>
    );
  }

  if (kind === 'stools') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        {[-9, 9].map((ox) => (
          <g key={ox} transform={`translate(${ox}, ${ox > 0 ? 4 : 0})`}>
            <ellipse rx="6" ry="3" fill="#B5472F" stroke={INK} strokeWidth="1.2" transform="translate(0,-9)" />
            <line x1="-4" y1="-8" x2="-4" y2="0" stroke={INK} strokeWidth="1.5" />
            <line x1="4" y1="-8" x2="4" y2="0" stroke={INK} strokeWidth="1.5" />
          </g>
        ))}
      </g>
    );
  }

  if (kind === 'barrier_north' || kind === 'barrier_south') {
    return (
      <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
        <rect x="-3" y="-22" width="6" height="22" fill="#F4B400" stroke={INK} strokeWidth="1.4" />
        <g transform={kind === 'barrier_north' ? 'rotate(-16 0 -18)' : 'rotate(16 0 -18)'}>
          <rect x="0" y="-20" width="46" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <line x1="8" y1="-20" x2="14" y2="-15" stroke="#B5472F" strokeWidth="4" />
          <line x1="22" y1="-20" x2="28" y2="-15" stroke="#B5472F" strokeWidth="4" />
          <line x1="36" y1="-20" x2="42" y2="-15" stroke="#B5472F" strokeWidth="4" />
        </g>
        <circle cx="0" cy="-25" r="4" fill="#B5472F" stroke={INK} strokeWidth="1.2" className="crossing-lamp" />
      </g>
    );
  }

  // college_arch
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      <rect x="-34" y="-54" width="12" height="54" fill="#B5472F" stroke={INK} strokeWidth="1.8" />
      <rect x="22" y="-54" width="12" height="54" fill="#B5472F" stroke={INK} strokeWidth="1.8" />
      <path d="M -36 -54 Q 0 -76 36 -54 L 36 -46 Q 0 -64 -36 -46 Z" fill="#1F7A4D" stroke={INK} strokeWidth="1.8" />
      <text x="0" y="-56" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#FFF4DC">
        EXAM GATE 9:30
      </text>
      {/* Iron gate bars */}
      {[-18, -10, -2, 6, 14].map((bx) => (
        <line key={bx} x1={bx} y1="-44" x2={bx} y2="0" stroke={INK} strokeWidth="2" />
      ))}
    </g>
  );
}

const NPC_COLORS: Record<WorldNpcSpec['id'], { shirt: string; pants: string; hat?: string; hair: string }> = {
  raju: { shirt: '#F4B400', pants: '#3B424D', hair: '#222831' },
  rohan: { shirt: '#1F7A4D', pants: '#334155', hair: '#222831' },
  sharma: { shirt: '#FFFDF7', pants: '#6B7280', hair: '#4B5563' },
  kaka: { shirt: '#E7E5E4', pants: '#A8A29E', hair: '#F3F4F6' },
  yadav: { shirt: '#C2A878', pants: '#7D6644', hat: '#8D6E4C', hair: '#222831' },
};

export function NpcFigure({ npc }: { npc: WorldNpcSpec }) {
  const sp = isoToScreen(npc.x, npc.y);
  const style = NPC_COLORS[npc.id];
  const depth = (npc.x + npc.y).toFixed(2);

  return (
    <g
      data-depth={depth}
      transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}
    >
      <ellipse rx="11" ry="5.5" fill={INK} opacity="0.24" />
      <g className={npc.id === 'kaka' ? 'iso-idle-slow' : 'iso-idle'}>
        <g transform={`scale(${npc.facing}, 1)`}>
          {/* Legs */}
          <rect x="-4.5" y="-14" width="3.8" height="14" rx="1.8" fill={style.pants} stroke={INK} strokeWidth="1" />
          <rect x="0.7" y="-14" width="3.8" height="14" rx="1.8" fill={style.pants} stroke={INK} strokeWidth="1" />

          {/* Kaka's walking stick */}
          {npc.id === 'kaka' && (
            <line x1="10" y1="-22" x2="12" y2="0" stroke="#6E4B32" strokeWidth="2.3" strokeLinecap="round" />
          )}

          {/* Torso */}
          <rect
            x="-8"
            y="-32"
            width="16"
            height="19"
            rx="4"
            fill={style.shirt}
            stroke={INK}
            strokeWidth="1.8"
          />

          {/* Head */}
          <circle cx="0" cy="-40" r="8" fill={npc.id === 'kaka' ? '#E8C5A5' : '#D9A77F'} stroke={INK} strokeWidth="1.8" />

          {/* Hair / cap */}
          {npc.id === 'yadav' ? (
            <>
              <path d="M -8 -43 L 8 -43 L 6 -50 Q 0 -53 -6 -50 Z" fill={style.hat} stroke={INK} strokeWidth="1.4" />
              <rect x="-9" y="-44" width="18" height="3" rx="1" fill={INK} />
            </>
          ) : (
            <path d="M -8 -41 Q 0 -51 8 -41 Z" fill={style.hair} stroke={INK} strokeWidth="1" />
          )}

          {/* Eyes & signature detail */}
          <circle cx="3" cy="-40" r="1.3" fill={INK} />
          {(npc.id === 'raju' || npc.id === 'yadav') && (
            <path d="M -1 -37 Q 3 -39 6 -36" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          )}
          {(npc.id === 'sharma' || npc.id === 'kaka') && (
            <circle cx="3" cy="-40" r="3" fill="none" stroke={INK} strokeWidth="1" />
          )}
        </g>
      </g>

      {/* Name tag */}
      <rect
        x={-(npc.name.length * 3.1 + 7)}
        y="-68"
        width={npc.name.length * 6.2 + 14}
        height="14"
        rx="4"
        fill="#FFF4DC"
        stroke={INK}
        strokeWidth="1.3"
      />
      <text y="-58" textAnchor="middle" fontSize="7.6" fontWeight="800" fill={INK}>
        {npc.name}
      </text>
    </g>
  );
}

export function VehicleSprite({ kind }: { kind: TransportId }) {
  if (kind === 'bus') {
    return (
      <g>
        <ellipse rx="28" ry="11" fill={INK} opacity="0.24" />
        <rect x="-26" y="-30" width="52" height="24" rx="4" fill="#B5472F" stroke={INK} strokeWidth="2" />
        <rect x="-26" y="-17" width="52" height="6" fill="#FFF4DC" />
        <rect x="-20" y="-27" width="10" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <rect x="-6" y="-27" width="10" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <rect x="8" y="-27" width="12" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
        <circle cx="-14" cy="-5" r="5" fill={INK} />
        <circle cx="14" cy="-5" r="5" fill={INK} />
      </g>
    );
  }

  if (kind === 'bike') {
    return (
      <g>
        <ellipse rx="17" ry="7" fill={INK} opacity="0.24" />
        <circle cx="-11" cy="-5" r="5.5" fill={INK} />
        <circle cx="11" cy="-5" r="5.5" fill={INK} />
        <path d="M -12 -9 L 0 -17 L 12 -9 L 4 -9 Z" fill="#1F7A4D" stroke={INK} strokeWidth="1.8" />
        <line x1="8" y1="-15" x2="12" y2="-23" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        {/* Rider */}
        <circle cx="-1" cy="-31" r="6" fill="#E3B18A" stroke={INK} strokeWidth="1.6" />
        <rect x="-6" y="-25" width="10" height="12" rx="3" fill="#F4B400" stroke={INK} strokeWidth="1.6" />
      </g>
    );
  }

  if (kind === 'walk') {
    return (
      <g className="iso-walking">
        <ellipse rx="12" ry="6" fill={INK} opacity="0.25" />
        <g className="iso-leg-a">
          <rect x="-4" y="-14" width="4" height="14" rx="2" fill={INK} />
        </g>
        <g className="iso-leg-b">
          <rect x="1" y="-14" width="4" height="14" rx="2" fill={INK} />
        </g>
        <g className="iso-body">
          <rect x="-8" y="-30" width="16" height="18" rx="4" fill="#1F7A4D" stroke={INK} strokeWidth="2" />
          <circle cx="0" cy="-38" r="8" fill="#E3B18A" stroke={INK} strokeWidth="2" />
          <path d="M -8 -39 Q 0 -50 8 -39 Z" fill={INK} />
        </g>
      </g>
    );
  }

  // auto / shared
  return (
    <g>
      <ellipse rx="21" ry="9" fill={INK} opacity="0.24" />
      {/* Green lower body + yellow hood */}
      <path d="M -18 -6 L 18 -6 L 16 -18 L -16 -18 Z" fill="#1F7A4D" stroke={INK} strokeWidth="2" />
      <path d="M -18 -17 Q -12 -32 6 -32 L 15 -22 L 16 -17 Z" fill="#F4B400" stroke={INK} strokeWidth="2" />
      <rect x="4" y="-26" width="8" height="8" rx="1.5" fill="#DCEBF2" stroke={INK} strokeWidth="1.2" />
      <circle cx="-11" cy="-5" r="4.5" fill={INK} />
      <circle cx="11" cy="-5" r="4.5" fill={INK} />
    </g>
  );
}
