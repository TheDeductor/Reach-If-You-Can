import { Phase, TransportId } from '../game/state';
import { useGameStore } from '../store/gameStore';

type NodeIcon = 'home' | 'auto' | 'crossing' | 'chai' | 'hospital' | 'fork' | 'gate';

interface MapNode {
  id: string;
  label: string;
  sublabel: string;
  /** Full-size map position (viewBox 240 x 430) */
  x: number;
  y: number;
  /** Compact minimap position (viewBox 180 x 230) */
  cx: number;
  cy: number;
  phases: readonly Phase[];
  icon: NodeIcon;
}

const NODES: readonly MapNode[] = [
  { id: 'home', label: 'Home', sublabel: '8:10 AM', x: 54, y: 44, cx: 22, cy: 34, phases: ['pack', 'transport'], icon: 'home' },
  { id: 'stand', label: 'Auto Stand', sublabel: 'Raju', x: 162, y: 96, cx: 132, cy: 50, phases: ['bargain'], icon: 'auto' },
  { id: 'event', label: 'Crossing', sublabel: 'Rush zone', x: 78, y: 162, cx: 42, cy: 88, phases: ['event'], icon: 'crossing' },
  { id: 'chai', label: 'Chai Tapri', sublabel: 'Sharma ji', x: 164, y: 230, cx: 134, cy: 116, phases: ['chai'], icon: 'chai' },
  { id: 'kaka', label: 'Hospital Turn', sublabel: 'Kaka', x: 76, y: 296, cx: 40, cy: 156, phases: ['kaka'], icon: 'hospital' },
  { id: 'lastLeg', label: 'Final Turn', sublabel: 'Choose path', x: 148, y: 346, cx: 130, cy: 180, phases: ['lastLeg'], icon: 'fork' },
  { id: 'gate', label: 'College Gate', sublabel: '9:30 AM', x: 118, y: 392, cx: 72, cy: 204, phases: ['gate', 'ending'], icon: 'gate' },
];

const ROAD_FULL =
  'M 54 44 Q 112 56 162 96 Q 136 130 78 162 Q 120 194 164 230 Q 116 258 76 296 Q 108 322 148 346 Q 136 372 118 392';
const ROAD_COMPACT =
  'M 22 34 Q 76 36 132 50 Q 108 72 42 88 Q 98 100 134 116 Q 94 138 40 156 Q 96 166 130 180 Q 114 198 72 204';
const SHORTCUT_FULL = 'M 164 230 Q 208 302 118 392';
const SHORTCUT_COMPACT = 'M 134 116 Q 172 168 72 204';

function getActiveNode(phase: Phase): MapNode {
  return NODES.find((n) => n.phases.includes(phase)) ?? NODES[0]!;
}

function getVehicleBadge(transport: TransportId | null): string {
  switch (transport) {
    case 'bus':
      return 'BUS';
    case 'shared':
    case 'own':
      return 'AUTO';
    case 'bike':
      return 'BIKE';
    case 'walk':
      return 'WALK';
    default:
      return 'YOU';
  }
}

function NodeGlyph({ icon, tone }: { icon: NodeIcon; tone: 'ink' | 'white' }) {
  const c = tone === 'white' ? '#FFFFFF' : '#222831';
  const sw = 1.6;
  switch (icon) {
    case 'home':
      return (
        <g fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M -5.5 0 L 0 -5.5 L 5.5 0" />
          <path d="M -4 -0.5 L -4 5 L 4 5 L 4 -0.5" />
          <rect x="-1.2" y="2" width="2.4" height="3" fill={c} stroke="none" />
        </g>
      );
    case 'auto':
      return (
        <g>
          <path
            d="M -5.5 2 L -5.5 -1.5 Q -4.5 -5 0.5 -5 L 4 -2.5 L 5.5 2 Z"
            fill="none"
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <circle cx="-3" cy="3" r="1.6" fill={c} />
          <circle cx="3.2" cy="3" r="1.6" fill={c} />
        </g>
      );
    case 'crossing':
      return (
        <g fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round">
          <path d="M -5 -5 L 5 5 M -5 5 L 5 -5" />
          <path d="M -6 1.5 L 6 1.5" strokeWidth="1.2" />
        </g>
      );
    case 'chai':
      return (
        <g fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M -4 -1.5 L 4 -1.5 L 3 4 L -3 4 Z" />
          <path d="M 4 0 Q 6.2 0 6.2 1.8 Q 6.2 3.4 4 3" />
          <path d="M -1.5 -3.5 L -1.5 -5.5 M 1.2 -3.5 L 1.2 -5.5" strokeWidth="1.2" />
        </g>
      );
    case 'hospital':
      return (
        <g fill={c}>
          <rect x="-1.3" y="-5" width="2.6" height="10" rx="0.5" />
          <rect x="-5" y="-1.3" width="10" height="2.6" rx="0.5" />
        </g>
      );
    case 'fork':
      return (
        <g fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0 5 L 0 0" />
          <path d="M 0 0 L -4.5 -4.5 M 0 0 L 4.5 -4.5" />
        </g>
      );
    case 'gate':
      return (
        <g fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M -5 5 L -5 -1.5 Q 0 -6.5 5 -1.5 L 5 5" />
          <path d="M -2.2 5 L -2.2 -0.5 M 2.2 5 L 2.2 -0.5" strokeWidth="1.2" />
        </g>
      );
  }
}

export function Map({ compact = false }: { compact?: boolean }) {
  const state = useGameStore((s) => s.state);
  const activeNode = getActiveNode(state.phase);
  const activeIdx = Math.max(0, NODES.findIndex((n) => n.id === activeNode.id));
  const knowsShortcut = state.memory.includes('asked_sharma');
  const rained = state.eventId === 'sudden_rain';
  const progress = Math.max(0, Math.min(100, (activeIdx / (NODES.length - 1)) * 100));

  const markerFill =
    state.transport === 'bus'
      ? '#B5472F'
      : state.transport === 'bike'
        ? '#1F7A4D'
        : '#F4B400';

  const roadD = compact ? ROAD_COMPACT : ROAD_FULL;
  const shortcutD = compact ? SHORTCUT_COMPACT : SHORTCUT_FULL;
  const viewBox = compact ? '0 0 180 230' : '0 0 240 430';
  const fontLabel = compact ? 10.6 : 12;
  const fontSub = compact ? 8.4 : 9.5;
  const labelGap = compact ? 12.5 : 15;
  const curR = compact ? 10.5 : 12;
  const nodeR = compact ? 8.5 : 10;
  const glyphScale = compact ? 0.84 : 1;

  const mx = compact ? activeNode.cx : activeNode.x;
  const my = compact ? activeNode.cy : activeNode.y;
  const badge = getVehicleBadge(state.transport);
  const pillW = (compact ? badge.length * 4.2 : badge.length * 4.8) + (compact ? 10 : 14);
  const pillH = compact ? 12 : 14;
  const pillLift = compact ? 18 : 23;

  const shortcutLabel = knowsShortcut ? (rained ? 'MUDDY 8m' : 'SHORTCUT 5m') : 'GALI LOCKED';
  const shortcutColor = knowsShortcut ? (rained ? '#B5472F' : '#1F7A4D') : '#7C8893';
  const slx = compact ? 148 : 190;
  const sly = compact ? 133 : 330;
  const slW = shortcutLabel.length * (compact ? 4.6 : 4.9) + 10;
  const slH = compact ? 12 : 14;
  const anchorX = compact ? 135 : 172;
  const anchorY = compact ? 158 : 315;

  const gate = NODES[NODES.length - 1]!;
  const gx = compact ? gate.cx : gate.x;
  const gy = compact ? gate.cy : gate.y;

  return (
    <aside
      aria-label="City route map"
      className={
        compact
          ? 'rounded-xl border-2 border-ink bg-white p-2 shadow-[3px_3px_0_#222831] flex flex-col w-[172px] h-[220px] overflow-hidden'
          : 'rounded-xl border-2 border-ink bg-white p-3 shadow-[3px_3px_0_#222831] flex flex-col justify-between h-full overflow-hidden'
      }
    >
      <div className={`flex items-center justify-between ${compact ? 'mb-1' : 'mb-1.5'}`}>
        <h2 className={`${compact ? 'text-[11px]' : 'text-sm'} font-extrabold uppercase tracking-wider text-ink`}>
          {compact ? 'Route' : 'City Map'}
        </h2>
        <span className="rounded border border-ink/30 bg-[#F6F7F8] px-1.5 py-0.5 text-[9.5px] font-bold text-brick">
          {badge}
        </span>
      </div>

      <div className="relative flex-1 min-h-0 rounded-lg border-2 border-ink bg-[#F6F7F8] overflow-hidden">
        <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Route from Home to College Gate">
          <rect x="0" y="0" width={compact ? 180 : 240} height={compact ? 230 : 430} fill="#F6F7F8" />

          {/* Decorative white city blocks and a small park */}
          {compact ? (
            <>
              <rect x="8" y="58" width="26" height="18" rx="3" fill="#FFFFFF" stroke="#C9D2DA" strokeWidth="1" />
              <rect x="152" y="76" width="22" height="24" rx="3" fill="#E2E6EA" stroke="#C9D2DA" strokeWidth="1" />
              <rect x="10" y="126" width="22" height="24" rx="3" fill="#E2E6EA" stroke="#C9D2DA" strokeWidth="1" />
              <rect x="152" y="186" width="22" height="18" rx="3" fill="#FFFFFF" stroke="#C9D2DA" strokeWidth="1" />
              <rect x="14" y="12" width="38" height="12" rx="3" fill="#DDE8D5" stroke="#C9D2DA" strokeWidth="1" />
            </>
          ) : (
            <>
              <rect x="12" y="86" width="46" height="34" rx="4" fill="#FFFFFF" stroke="#C9D2DA" strokeWidth="1.2" />
              <rect x="184" y="132" width="42" height="40" rx="4" fill="#E2E6EA" stroke="#C9D2DA" strokeWidth="1.2" />
              <rect x="16" y="206" width="44" height="44" rx="4" fill="#E2E6EA" stroke="#C9D2DA" strokeWidth="1.2" />
              <rect x="182" y="272" width="44" height="36" rx="4" fill="#FFFFFF" stroke="#C9D2DA" strokeWidth="1.2" />
              <rect x="64" y="8" width="78" height="24" rx="4" fill="#DDE8D5" stroke="#C9D2DA" strokeWidth="1.2" />
            </>
          )}

          {/* Tiny green trees */}
          <circle cx={compact ? 26 : 30} cy={compact ? 20 : 22} r={compact ? 4.5 : 7} fill="#1F7A4D" opacity="0.35" />
          <circle cx={compact ? 58 : 120} cy={compact ? 20 : 24} r={compact ? 4 : 8} fill="#1F7A4D" opacity="0.28" />
          <circle cx={compact ? 170 : 206} cy={compact ? 60 : 60} r={compact ? 4.5 : 9} fill="#1F7A4D" opacity="0.26" />
          <circle cx={compact ? 22 : 28} cy={compact ? 200 : 356} r={compact ? 5 : 10} fill="#1F7A4D" opacity="0.26" />
          <circle cx={compact ? 168 : 214} cy={compact ? 210 : 376} r={compact ? 4 : 8} fill="#1F7A4D" opacity="0.3" />

          {/* Railway track across the Crossing stop */}
          {compact ? (
            <g opacity="0.55">
              <line x1="4" y1="86" x2="62" y2="86" stroke="#B5472F" strokeWidth="2" />
              <line x1="4" y1="91" x2="62" y2="91" stroke="#B5472F" strokeWidth="1.2" strokeDasharray="3 3" />
            </g>
          ) : (
            <g opacity="0.55">
              <line x1="10" y1="158" x2="152" y2="158" stroke="#B5472F" strokeWidth="2.6" />
              <line x1="10" y1="164" x2="152" y2="164" stroke="#B5472F" strokeWidth="1.6" strokeDasharray="3 4" />
            </g>
          )}

          {/* Road: kerb, sidewalk, dark slate road, completed segment, white lane dashes */}
          <path d={roadD} fill="none" stroke="#C9D2DA" strokeWidth={compact ? 15 : 21} strokeLinecap="round" strokeLinejoin="round" />
          <path d={roadD} fill="none" stroke="#FFFFFF" strokeWidth={compact ? 13.5 : 19} strokeLinecap="round" strokeLinejoin="round" />
          <path d={roadD} fill="none" stroke="#3B424D" strokeWidth={compact ? 9.5 : 13.5} strokeLinecap="round" strokeLinejoin="round" />
          {progress > 0 && (
            <path
              d={roadD}
              fill="none"
              stroke="#1F7A4D"
              strokeWidth={compact ? 9.5 : 13.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              strokeDasharray={`${progress} 100`}
            />
          )}
          <path
            d={roadD}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={compact ? 1.6 : 2.2}
            strokeDasharray="5 6"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Shortcut gali with a fixed label and a leader line */}
          <path
            d={shortcutD}
            fill="none"
            stroke={knowsShortcut ? shortcutColor : '#B4BEC8'}
            strokeWidth={knowsShortcut ? 3.2 : 1.8}
            strokeDasharray={knowsShortcut ? '5 4' : '2 5'}
            strokeLinecap="round"
            opacity={knowsShortcut ? 0.95 : 0.85}
          />
          <line
            x1={slx - 8}
            y1={sly + slH / 2}
            x2={anchorX}
            y2={anchorY}
            stroke={shortcutColor}
            strokeWidth="1.2"
          />
          <rect
            x={slx - slW / 2}
            y={sly - slH / 2}
            width={slW}
            height={slH}
            rx={slH / 2}
            fill="#FFFFFF"
            stroke={shortcutColor}
            strokeWidth="1.2"
          />
          <text
            x={slx}
            y={sly + (compact ? 2.6 : 3.1)}
            textAnchor="middle"
            fontSize={compact ? 6.4 : 7.4}
            fontWeight="800"
            fill={knowsShortcut ? shortcutColor : '#55616D'}
            letterSpacing="0.2"
          >
            {shortcutLabel}
          </text>

          {/* Stops with pictograms and labels */}
          {NODES.map((node, idx) => {
            const nx = compact ? node.cx : node.x;
            const ny = compact ? node.cy : node.y;
            const done = idx < activeIdx;
            const current = idx === activeIdx;
            const labelRight = nx < (compact ? 90 : 120);
            const r = current ? curR : nodeR;
            return (
              <g key={node.id}>
                {current && <circle cx={nx} cy={ny} r={r + 4} fill="#F4B400" opacity="0.22" />}
                <circle
                  cx={nx}
                  cy={ny}
                  r={r}
                  fill={current ? '#F4B400' : done ? '#1F7A4D' : '#FFFFFF'}
                  stroke="#222831"
                  strokeWidth="2.2"
                />
                <g transform={`translate(${nx}, ${ny}) scale(${glyphScale})`}>
                  <NodeGlyph icon={node.icon} tone={done ? 'white' : 'ink'} />
                </g>
                <text
                  x={labelRight ? nx + labelGap : nx - labelGap}
                  y={ny - (compact ? 0.5 : 1)}
                  textAnchor={labelRight ? 'start' : 'end'}
                  fontSize={fontLabel}
                  fontWeight={current ? '800' : '700'}
                  fill="#222831"
                >
                  {node.label}
                </text>
                {!(compact && node.id === 'gate') && (
                  <text
                    x={labelRight ? nx + labelGap : nx - labelGap}
                    y={ny + (compact ? 8.5 : 10.5)}
                    textAnchor={labelRight ? 'start' : 'end'}
                    fontSize={fontSub}
                    fill={current ? '#B5472F' : '#222831'}
                    opacity={current ? 1 : 0.6}
                  >
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}

          {/* 9:30 AM gate tick at the College Gate */}
          <g transform={`translate(${gx}, ${gy + (compact ? 10.5 : 12)})`}>
            <line x1="0" y1="0" x2="0" y2={compact ? 4 : 6} stroke="#B5472F" strokeWidth="2" />
            {compact ? (
              <text y="14" textAnchor="middle" fontSize="7" fontWeight="800" fill="#B5472F">
                9:30
              </text>
            ) : (
              <>
                <rect x="-19" y="5" width="38" height="13" rx="3" fill="#F4B400" stroke="#222831" strokeWidth="1.4" />
                <text y="14.5" textAnchor="middle" fontSize="7.6" fontWeight="800" fill="#222831">
                  9:30
                </text>
              </>
            )}
          </g>

          {/* Current position marker with white YOU/vehicle pill above it */}
          <g
            style={{
              transform: `translate(${mx}px, ${my}px)`,
              transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle r={compact ? 14 : 18} fill={markerFill} opacity="0.22">
              <animate attributeName="r" values={compact ? '10;16;10' : '14;21;14'} dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.32;0.05;0.32" dur="1.8s" repeatCount="indefinite" />
            </circle>
            <g transform={`translate(0, ${-pillLift})`}>
              <polygon points="-3.2,3 3.2,3 0,8" fill="#FFFFFF" stroke="#222831" strokeWidth="1.3" strokeLinejoin="round" />
              <rect
                x={-pillW / 2}
                y={-pillH / 2}
                width={pillW}
                height={pillH}
                rx={pillH / 2}
                fill="#FFFFFF"
                stroke="#222831"
                strokeWidth="1.6"
              />
              <text
                y={compact ? 2.5 : 3}
                textAnchor="middle"
                fontSize={compact ? 6.6 : 7.4}
                fontWeight="800"
                fill="#222831"
              >
                {badge}
              </text>
            </g>
            <circle r={compact ? 4 : 5} fill={markerFill} stroke="#222831" strokeWidth="1.8" />
          </g>
        </svg>

        {rained && (
          <div className="rain-overlay absolute inset-0 pointer-events-none opacity-65" />
        )}
      </div>

      {!compact && (
        <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-ink/70">
          <span>
            {knowsShortcut ? (rained ? 'Shortcut: Muddy 8m' : 'Shortcut: Open 5m') : 'Shortcut: Locked'}
          </span>
          {rained && <span className="text-brick font-bold">Rainy</span>}
        </div>
      )}
    </aside>
  );
}
