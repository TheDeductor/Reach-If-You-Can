import { TransportId } from '../../game/state';
import { isoToScreen } from './iso';
import { PhaseBlockerSpec, PropKind, WorldNpcSpec } from './layout';
import { CollegeGateLandmark, IsoBuilding } from './Landmarks';

export { IsoBuilding };

// Strictly 5-color palette: #FFF4DC #F4B400 #1F7A4D #B5472F #222831
const CREAM = '#FFF4DC';
const YELLOW = '#F4B400';
const YELLOW_DARK = '#C78E00';
const GREEN = '#1F7A4D';
const GREEN_LIGHT = '#2B935E';
const GREEN_DARK = '#145534';
const BRICK = '#B5472F';
const BRICK_DARK = '#8A3320';
const INK = '#222831';
const SLATE = '#3B424D';
const GLASS = '#C8DCE3';

/** Multi-cube 2.5D isometric neem/small tree matching reference sheet */
export function BlockyTreeSprite({ big }: { big: boolean }) {
  const s = big ? 1.0 : 0.78;
  const cube = (cx: number, cy: number, size: number) => (
    <g transform={`translate(${cx}, ${cy})`}>
      <polygon
        points={`0,${-size} ${size * 1.15},${-size * 0.45} 0,${size * 0.1} ${-size * 1.15},${-size * 0.45}`}
        fill={GREEN_LIGHT}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={`${-size * 1.15},${-size * 0.45} 0,${size * 0.1} 0,${size} ${-size * 1.15},${size * 0.45}`}
        fill={GREEN}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={`0,${size * 0.1} ${size * 1.15},${-size * 0.45} ${size * 1.15},${size * 0.45} 0,${size}`}
        fill={GREEN_DARK}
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
        <rect x="-4.5" y="-28" width="9" height="28" rx="1.5" fill="#6E4B32" stroke={INK} strokeWidth="1.6" />
        {cube(-13, -34, 12)}
        {cube(13, -32, 11)}
        {cube(0, -40, 14)}
        {cube(0, -54, 10)}
      </g>
    </g>
  );
}

/** Student Player character sprite matching sprite sheet (cream tee, brick backpack, dark messy hair) */
export function PlayerSprite({ walking = false, facing = 1 }: { walking?: boolean; facing?: 1 | -1 }) {
  return (
    <g className={walking ? 'iso-walking' : undefined}>
      <ellipse rx="13" ry="6.5" fill={INK} opacity="0.26" />
      <g transform={`scale(${facing}, 1)`}>
        <g className="iso-leg-a">
          <rect x="-5" y="-14" width="4.4" height="13" rx="1.8" fill={SLATE} stroke={INK} strokeWidth="1.2" />
          <rect x="-5.5" y="-2.5" width="6.5" height="3.2" rx="1.2" fill={CREAM} stroke={INK} strokeWidth="1" />
        </g>
        <g className="iso-leg-b">
          <rect x="0.6" y="-14" width="4.4" height="13" rx="1.8" fill={SLATE} stroke={INK} strokeWidth="1.2" />
          <rect x="0.2" y="-2.5" width="6.5" height="3.2" rx="1.2" fill={CREAM} stroke={INK} strokeWidth="1" />
        </g>
        <g className="iso-body">
          {/* Brick backpack + shoulder strap */}
          <rect x="-12.5" y="-31" width="7" height="15" rx="2.2" fill={BRICK} stroke={INK} strokeWidth="1.6" />
          <rect x="-8.2" y="-31" width="16.4" height="18.5" rx="4" fill={CREAM} stroke={INK} strokeWidth="2" />
          <line x1="-5" y1="-30" x2="-4" y2="-16" stroke={BRICK_DARK} strokeWidth="2" />
          {/* Arms */}
          <rect x="7" y="-28" width="3.8" height="11" rx="1.6" fill="#E3B18A" stroke={INK} strokeWidth="1.2" />
          {/* Head */}
          <circle cx="0" cy="-40" r="8.4" fill="#E3B18A" stroke={INK} strokeWidth="2" />
          {/* Messy dark hair */}
          <path d="M -8.8 -41 Q -6 -53 3 -52 Q 9.5 -50 9 -40 Q 2 -45 -8.8 -41 Z" fill={INK} />
          <circle cx="3" cy="-40.5" r="1.4" fill={INK} />
          <path d="M 1 -36.5 Q 3.5 -35 5.5 -36.5" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

/** Reference-matched raw prop art (reusable in both StreetProp and AssetGallery) */
export function PropArt({ kind, color }: { kind: Exclude<PropKind, 'college_arch'>; color?: string }) {
  if (kind === 'neem_tree' || kind === 'small_tree') {
    return <BlockyTreeSprite big={kind === 'neem_tree'} />;
  }
  if (kind === 'pole') {
    return (
      <g>
        <ellipse rx="6" ry="3" fill={INK} opacity="0.2" />
        <rect x="-2.5" y="-76" width="5" height="76" fill="#DFC7A0" stroke={INK} strokeWidth="1.5" />
        <rect x="-6.5" y="-50" width="13" height="14" rx="1.5" fill="#6B7280" stroke={INK} strokeWidth="1.3" />
        <line x1="-15" y1="-70" x2="15" y2="-70" stroke="#5C4033" strokeWidth="3" />
        <line x1="-12" y1="-62" x2="12" y2="-62" stroke="#5C4033" strokeWidth="2.5" />
        <circle cx="-11" cy="-72" r="2.2" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
        <circle cx="11" cy="-72" r="2.2" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'street_lamp') {
    return (
      <g>
        <ellipse rx="5" ry="2.5" fill={INK} opacity="0.2" />
        <rect x="-2" y="-56" width="4" height="56" fill={SLATE} stroke={INK} strokeWidth="1.3" />
        <path d="M 0 -54 Q 10 -60 14 -50" fill="none" stroke={INK} strokeWidth="2.2" />
        <polygon points="10,-50 18,-50 16,-42 12,-42" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
      </g>
    );
  }
  if (kind === 'scooter') {
    return (
      <g>
        <ellipse rx="14" ry="6" fill={INK} opacity="0.2" />
        <circle cx="-8" cy="-3" r="4.5" fill={INK} />
        <circle cx="9" cy="-3" r="4.5" fill={INK} />
        <path d="M -11 -7 Q -6 -16 3 -14 L 11 -9 L 11 -5 L -11 -5 Z" fill={color ?? GREEN} stroke={INK} strokeWidth="1.6" />
        <rect x="-9" y="-14" width="11" height="4" rx="1.5" fill={INK} />
        <line x1="8" y1="-12" x2="12" y2="-21" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="8" y1="-21" x2="15" y2="-21" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'parked_auto') {
    return <VehicleSprite kind="own" />;
  }
  if (kind === 'cow_resting' || kind === 'cow_standing') {
    const standing = kind === 'cow_standing';
    return (
      <g>
        <ellipse rx="18" ry="8" fill={INK} opacity="0.18" />
        {standing && (
          <>
            <line x1="-8" y1="-10" x2="-8" y2="0" stroke={CREAM} strokeWidth="4" />
            <line x1="-8" y1="-10" x2="-8" y2="0" stroke={INK} strokeWidth="1.2" />
            <line x1="6" y1="-10" x2="6" y2="0" stroke={CREAM} strokeWidth="4" />
            <line x1="6" y1="-10" x2="6" y2="0" stroke={INK} strokeWidth="1.2" />
            <line x1="2" y1="-10" x2="2" y2="0" stroke={INK} strokeWidth="1.2" />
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
      <g>
        <ellipse rx="15" ry="7" fill={INK} opacity="0.2" />
        <rect x="-13" y="-16" width="26" height="6" rx="1" fill={BRICK} stroke={INK} strokeWidth="1.4" />
        <line x1="-10" y1="-10" x2="-10" y2="0" stroke={INK} strokeWidth="2.4" />
        <line x1="10" y1="-10" x2="10" y2="0" stroke={INK} strokeWidth="2.4" />
        <ellipse cx="0" cy="-22" rx="7" ry="5.5" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
        <path d="M 6 -23 L 12 -27" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M -5 -23 Q -10 -31 0 -31 Q 4 -31 4 -26" fill="none" stroke={INK} strokeWidth="1.6" />
        <rect x="-11" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        <rect x="8" y="-21" width="3.5" height="5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
      </g>
    );
  }
  if (kind === 'stools') {
    return (
      <g>
        {[
          { ox: -10, fill: GREEN, dark: GREEN_DARK },
          { ox: 10, fill: YELLOW, dark: YELLOW_DARK },
        ].map((s, i) => (
          <g key={i} transform={`translate(${s.ox}, ${i === 1 ? 4 : 0})`}>
            <polygon points="-7,-12 7,-12 5,-8 -5,-8" fill={s.fill} stroke={INK} strokeWidth="1.3" />
            <rect x="-6" y="-8" width="3" height="8" fill={s.dark} stroke={INK} strokeWidth="1.1" />
            <rect x="3" y="-8" width="3" height="8" fill={s.dark} stroke={INK} strokeWidth="1.1" />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'bench') {
    return (
      <g>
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
      <g>
        <ellipse cx="-6" cy="-4" rx="7" ry="5" fill={CREAM} stroke={INK} strokeWidth="1.3" />
        <circle cx="3" cy="-3" r="3" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
        <circle cx="8" cy="-1" r="2.8" fill={BRICK} stroke={INK} strokeWidth="1.1" />
        <circle cx="1" cy="-1" r="2.6" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
      </g>
    );
  }
  if (kind === 'cones') {
    return <TrafficConesCluster />;
  }
  if (kind === 'signal_lamp') {
    return (
      <g>
        <rect x="-3" y="-44" width="6" height="44" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
        <line x1="-3" y1="-16" x2="3" y2="-12" stroke={INK} strokeWidth="3" />
        <line x1="-3" y1="-28" x2="3" y2="-24" stroke={INK} strokeWidth="3" />
        <line x1="-10" y1="-50" x2="10" y2="-36" stroke={CREAM} strokeWidth="4" />
        <line x1="-10" y1="-36" x2="10" y2="-50" stroke={CREAM} strokeWidth="4" />
        <line x1="-10" y1="-50" x2="10" y2="-36" stroke={INK} strokeWidth="1.6" />
        <line x1="-10" y1="-36" x2="10" y2="-50" stroke={INK} strokeWidth="1.6" />
        <circle cx="-7" cy="-30" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp" />
        <circle cx="7" cy="-30" r="4" fill={BRICK} stroke={INK} strokeWidth="1.2" className="crossing-lamp-alt" />
      </g>
    );
  }
  // barrier_north / barrier_south
  return (
    <g>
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

export function StreetProp({ kind, x, y, color }: { kind: PropKind; x: number; y: number; color?: string }) {
  const sp = isoToScreen(x, y);
  const depth = (x + y).toFixed(2);
  if (kind === 'college_arch') {
    return (
      <g data-depth={depth}>
        <CollegeGateLandmark x={sp.x} y={sp.y} />
      </g>
    );
  }
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      <PropArt kind={kind} color={color} />
    </g>
  );
}

export function TrafficConesCluster() {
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

export function PhaseBlocker({ blocker }: { blocker: PhaseBlockerSpec }) {
  const sp = isoToScreen(blocker.x, blocker.y);
  const depth = (blocker.x + blocker.y + 0.1).toFixed(2);
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      {blocker.kind === 'cow_cones' ? (
        <>
          <TrafficConesCluster />
          <g transform="translate(22, -4) scale(0.85)">
            <PropArt kind="cow_resting" />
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
      <rect x="-42" y="-34" width="84" height="13" rx="3" fill={INK} opacity="0.9" />
      <text y="-25" textAnchor="middle" fontSize="7" fontWeight="800" fill={YELLOW}>
        {blocker.label}
      </text>
    </g>
  );
}

/** Raw NPC figure art (reusable in both world and AssetGallery) */
export function NpcArt({ id, facing = 1 }: { id: WorldNpcSpec['id']; facing?: 1 | -1 }) {
  return (
    <g transform={`scale(${facing}, 1)`}>
      <rect x="-4.5" y="-14" width="4" height="14" rx="1.6" fill={id === 'rohan' ? SLATE : '#6E5A44'} stroke={INK} strokeWidth="1.2" />
      <rect x="0.5" y="-14" width="4" height="14" rx="1.6" fill={id === 'rohan' ? SLATE : '#6E5A44'} stroke={INK} strokeWidth="1.2" />

      {id === 'kaka' && (
        <>
          <line x1="11" y1="-22" x2="13" y2="0" stroke="#6E4B32" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="-15" y="-16" width="8" height="10" rx="1.5" fill={CREAM} stroke={INK} strokeWidth="1.3" />
        </>
      )}
      {id === 'yadav' && (
        <line x1="12" y1="-34" x2="12" y2="0" stroke="#6E4B32" strokeWidth="2.6" strokeLinecap="round" />
      )}
      {id === 'sharma' && (
        <g>
          <rect x="9" y="-24" width="5" height="6" rx="1" fill={CREAM} stroke={INK} strokeWidth="1.2" />
          <path d="M 11 -26 Q 13 -30 11 -33" fill="none" stroke={CREAM} strokeWidth="1.4" />
        </g>
      )}

      {id === 'raju' && (
        <>
          <rect x="-8" y="-32" width="16" height="19" rx="4" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
          <path d="M -6 -32 L -1 -32 L -3 -16 L -8 -18 Z" fill={GREEN} stroke={INK} strokeWidth="1.1" />
        </>
      )}
      {id === 'rohan' && (
        <>
          <rect x="-8" y="-32" width="16" height="19" rx="4" fill={INK} stroke={INK} strokeWidth="1.8" />
          <rect x="-3" y="-30" width="6" height="16" fill={CREAM} />
        </>
      )}
      {id === 'sharma' && (
        <>
          <rect x="-8" y="-32" width="16" height="19" rx="4" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          <rect x="-6" y="-26" width="12" height="14" rx="2" fill={BRICK} stroke={INK} strokeWidth="1.3" />
        </>
      )}
      {id === 'kaka' && (
        <rect x="-8" y="-32" width="16" height="19" rx="4" fill="#C9A875" stroke={INK} strokeWidth="1.8" />
      )}
      {id === 'yadav' && (
        <>
          <rect x="-8" y="-32" width="16" height="19" rx="4" fill="#9E9768" stroke={INK} strokeWidth="1.8" />
          <rect x="-8" y="-17" width="16" height="3.5" fill={INK} />
          <rect x="-2" y="-17.5" width="4" height="4.5" fill={YELLOW} />
        </>
      )}

      <circle cx="0" cy="-41" r="8.2" fill={id === 'kaka' ? '#E8C5A5' : '#D9A77F'} stroke={INK} strokeWidth="1.8" />

      {id === 'raju' && (
        <>
          <path d="M -9 -44 L 9 -44 L 7 -51 Q 0 -53 -7 -51 Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
          <rect x="-2" y="-45" width="12" height="3" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        </>
      )}
      {id === 'rohan' && (
        <path d="M -9 -41 Q -7 -53 2 -52 Q 10 -51 9 -40 Q 4 -46 -2 -45 Z" fill={INK} stroke={INK} strokeWidth="1" />
      )}
      {id === 'sharma' && (
        <>
          <path d="M -8 -42 Q -6 -48 -4 -44 M 4 -44 Q 6 -48 8 -42" stroke="#D1D5DB" strokeWidth="3.5" fill="none" />
          <rect x="-1" y="-47" width="2" height="5" fill={BRICK} />
        </>
      )}
      {id === 'kaka' && (
        <path d="M -8.5 -41 Q 0 -52 8.5 -41 Z" fill="#E5E7EB" stroke={INK} strokeWidth="1.2" />
      )}
      {id === 'yadav' && (
        <>
          <path d="M -9 -44 L 9 -44 L 7 -52 Q 0 -54 -7 -52 Z" fill={GREEN} stroke={INK} strokeWidth="1.5" />
          <rect x="-10" y="-45" width="20" height="3" rx="1" fill={INK} />
          <circle cx="0" cy="-48.5" r="2" fill={YELLOW} />
        </>
      )}

      <circle cx="3" cy="-41" r="1.3" fill={INK} />
      {(id === 'sharma' || id === 'kaka') && (
        <circle cx="3" cy="-41" r="3" fill="none" stroke={INK} strokeWidth="1.1" />
      )}
      {(id === 'raju' || id === 'yadav' || id === 'sharma') && (
        <path d="M -1 -37.5 Q 3 -39.5 6.5 -36.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

export function NpcFigure({ npc }: { npc: WorldNpcSpec }) {
  const sp = isoToScreen(npc.x, npc.y);
  const depth = (npc.x + npc.y).toFixed(2);
  return (
    <g data-depth={depth} transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}>
      <ellipse rx="11" ry="5.5" fill={INK} opacity="0.24" />
      <g className={npc.id === 'kaka' ? 'iso-idle-slow' : 'iso-idle'}>
        <NpcArt id={npc.id} facing={npc.facing} />
      </g>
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

export function PedestrianSprite({ variant }: { variant: 1 | 2 }) {
  return (
    <g className="iso-walking">
      <ellipse rx="9" ry="4" fill={INK} opacity="0.2" />
      <g className="iso-leg-a">
        <rect x="-3.5" y="-12" width="3" height="12" rx="1.4" fill={variant === 1 ? SLATE : CREAM} stroke={INK} strokeWidth="1" />
      </g>
      <g className="iso-leg-b">
        <rect x="0.5" y="-12" width="3" height="12" rx="1.4" fill={variant === 1 ? SLATE : CREAM} stroke={INK} strokeWidth="1" />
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

export function VehicleSprite({ kind }: { kind: TransportId }) {
  if (kind === 'bus') {
    return (
      <g>
        <ellipse rx="32" ry="12" fill={INK} opacity="0.24" />
        <rect x="-30" y="-34" width="60" height="28" rx="4" fill={BRICK} stroke={INK} strokeWidth="2" />
        <rect x="-30" y="-19" width="60" height="6" fill={CREAM} />
        <rect x="-24" y="-30" width="11" height="8" rx="1.5" fill={GLASS} stroke={INK} strokeWidth="1.2" />
        <rect x="-9" y="-30" width="11" height="8" rx="1.5" fill={GLASS} stroke={INK} strokeWidth="1.2" />
        <rect x="6" y="-30" width="16" height="8" rx="1.5" fill={GLASS} stroke={INK} strokeWidth="1.2" />
        <rect x="24" y="-16" width="6" height="4" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1" />
        <circle cx="-16" cy="-5" r="5.5" fill={INK} />
        <circle cx="16" cy="-5" r="5.5" fill={INK} />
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
    return <PlayerSprite walking />;
  }
  // Auto-rickshaw
  return (
    <g>
      <ellipse rx="22" ry="9" fill={INK} opacity="0.24" />
      <path d="M -19 -6 L 19 -6 L 17 -18 L -17 -18 Z" fill={GREEN} stroke={INK} strokeWidth="2" />
      <path d="M -19 -17 Q -12 -33 6 -33 L 16 -22 L 17 -17 Z" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <rect x="4" y="-27" width="8" height="8" rx="1.5" fill={GLASS} stroke={INK} strokeWidth="1.2" />
      <circle cx="-11" cy="-5" r="4.5" fill={INK} />
      <circle cx="11" cy="-5" r="4.5" fill={INK} />
    </g>
  );
}
