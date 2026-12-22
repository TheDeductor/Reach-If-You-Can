import { Phase, TransportId } from '../game/state';
import { useGameStore } from '../store/gameStore';

interface MapNode {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  phases: readonly Phase[];
}

const NODES: readonly MapNode[] = [
  { id: 'home', label: 'Home', sublabel: '8:10 AM', x: 56, y: 42, phases: ['pack', 'transport'] },
  { id: 'stand', label: 'Auto Stand', sublabel: 'Raju', x: 162, y: 92, phases: ['bargain'] },
  { id: 'event', label: 'Crossing', sublabel: 'Rush zone', x: 76, y: 158, phases: ['event'] },
  { id: 'chai', label: 'Chai Tapri', sublabel: 'Sharma ji', x: 166, y: 224, phases: ['chai'] },
  { id: 'kaka', label: 'Hospital Turn', sublabel: 'Kaka', x: 74, y: 292, phases: ['kaka'] },
  { id: 'lastLeg', label: 'Final Turn', sublabel: 'Choose path', x: 146, y: 344, phases: ['lastLeg'] },
  { id: 'gate', label: 'College Gate', sublabel: '9:30 AM', x: 118, y: 392, phases: ['gate', 'ending'] },
];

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

export function Map({ compact = false }: { compact?: boolean }) {
  const state = useGameStore((s) => s.state);
  const activeNode = getActiveNode(state.phase);
  const activeIdx = NODES.findIndex((n) => n.id === activeNode.id);
  const knowsShortcut = state.memory.includes('asked_sharma');
  const rained = state.eventId === 'sudden_rain';

  const markerFill =
    state.transport === 'bus'
      ? '#B5472F'
      : state.transport === 'bike'
        ? '#1F7A4D'
        : '#F4B400';

  return (
    <aside
      className={
        compact
          ? 'rounded-xl border-2 border-ink bg-white/95 p-2 shadow-[3px_3px_0_#222831] flex flex-col w-[172px] h-[220px] overflow-hidden'
          : 'rounded-xl border-2 border-ink bg-white/95 p-3 shadow-[3px_3px_0_#222831] flex flex-col justify-between h-full overflow-hidden'
      }
    >
      <div className={`flex items-center justify-between ${compact ? 'mb-1' : 'mb-1.5'}`}>
        <h2 className={`${compact ? 'text-[11px]' : 'text-sm'} font-extrabold uppercase tracking-wider text-ink`}>
          {compact ? 'Map' : 'City Map'}
        </h2>
        <span className="rounded border border-ink/40 bg-cream px-1.5 py-0.5 text-[9.5px] font-bold text-brick">
          {getVehicleBadge(state.transport)}
        </span>
      </div>

      <div className="relative flex-1 min-h-0 rounded-lg border-2 border-ink bg-cream overflow-hidden">
        <svg viewBox="0 0 240 430" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          {/* Decorative city blocks & trees */}
          <rect x="0" y="0" width="240" height="430" fill="#FFF4DC" />
          <rect x="14" y="88" width="48" height="32" rx="4" fill="#FDE6A8" stroke="#222831" strokeWidth="1.2" opacity="0.7" />
          <rect x="180" y="136" width="44" height="40" rx="4" fill="#E8DFC5" stroke="#222831" strokeWidth="1.2" opacity="0.7" />
          <rect x="18" y="210" width="46" height="42" rx="4" fill="#E8DFC5" stroke="#222831" strokeWidth="1.2" opacity="0.7" />
          <rect x="176" y="274" width="48" height="34" rx="4" fill="#FDE6A8" stroke="#222831" strokeWidth="1.2" opacity="0.7" />

          {/* Tiny green trees */}
          <circle cx="122" cy="50" r="8" fill="#1F7A4D" opacity="0.28" />
          <circle cx="196" cy="48" r="10" fill="#1F7A4D" opacity="0.24" />
          <circle cx="28" cy="348" r="11" fill="#1F7A4D" opacity="0.24" />
          <circle cx="206" cy="368" r="9" fill="#1F7A4D" opacity="0.28" />

          {/* Main road path */}
          <path
            d="M 56 42 Q 112 52 162 92 Q 134 128 76 158 Q 118 190 166 224 Q 116 254 74 292 Q 108 320 146 344 Q 134 370 118 392"
            fill="none"
            stroke="#222831"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.16"
          />
          <path
            d="M 56 42 Q 112 52 162 92 Q 134 128 76 158 Q 118 190 166 224 Q 116 254 74 292 Q 108 320 146 344 Q 134 370 118 392"
            fill="none"
            stroke="#222831"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Railway track lines across Crossing */}
          <line x1="12" y1="158" x2="148" y2="158" stroke="#B5472F" strokeWidth="2.5" opacity="0.45" />
          <line x1="12" y1="163" x2="148" y2="163" stroke="#B5472F" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.45" />

          {/* Shortcut gali path (revealed after asking Sharma ji) */}
          <path
            d="M 166 224 Q 204 298 118 392"
            fill="none"
            stroke={knowsShortcut ? (rained ? '#B5472F' : '#1F7A4D') : '#222831'}
            strokeWidth={knowsShortcut ? '3.5' : '1.5'}
            strokeDasharray={knowsShortcut ? '5 4' : '2 6'}
            opacity={knowsShortcut ? 0.95 : 0.25}
          />
          {knowsShortcut && (
            <text x="180" y="324" fontSize="8.5" fontWeight="700" fill={rained ? '#B5472F' : '#1F7A4D'}>
              {rained ? 'Muddy 8m' : 'Shortcut 5m'}
            </text>
          )}

          {/* Landmark nodes & labels */}
          {NODES.map((node, idx) => {
            const done = idx < activeIdx;
            const current = idx === activeIdx;
            const labelRight = node.x < 120;
            return (
              <g key={node.id}>
                {/* Landmark icon circles */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={current ? 11 : 8}
                  fill={current ? '#F4B400' : done ? '#1F7A4D' : '#FFFFFF'}
                  stroke="#222831"
                  strokeWidth="2.2"
                />
                {node.id === 'gate' && (
                  <path
                    d={`M ${node.x - 5} ${node.y + 3} L ${node.x - 5} ${node.y - 3} Q ${node.x} ${node.y - 7} ${node.x + 5} ${node.y - 3} L ${node.x + 5} ${node.y + 3}`}
                    fill="none"
                    stroke="#222831"
                    strokeWidth="1.5"
                  />
                )}
                {done && node.id !== 'gate' && (
                  <path
                    d={`M ${node.x - 3} ${node.y} L ${node.x - 0.5} ${node.y + 2.5} L ${node.x + 3.5} ${node.y - 2.5}`}
                    fill="none"
                    stroke="#FFF4DC"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <text
                  x={labelRight ? node.x + 15 : node.x - 15}
                  y={node.y - 1}
                  textAnchor={labelRight ? 'start' : 'end'}
                  fontSize="10.5"
                  fontWeight={current ? '800' : '700'}
                  fill="#222831"
                >
                  {node.label}
                </text>
                <text
                  x={labelRight ? node.x + 15 : node.x - 15}
                  y={node.y + 10}
                  textAnchor={labelRight ? 'start' : 'end'}
                  fontSize="8.5"
                  fill={current ? '#B5472F' : '#222831'}
                  opacity={current ? 1 : 0.6}
                >
                  {node.sublabel}
                </text>
              </g>
            );
          })}

          {/* Animated player marker */}
          <g
            style={{
              transform: `translate(${activeNode.x}px, ${activeNode.y}px)`,
              transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle r="15" fill={markerFill} opacity="0.25">
              <animate attributeName="r" values="12;19;12" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.35;0.05;0.35" dur="1.8s" repeatCount="indefinite" />
            </circle>
            <circle cy="-18" r="10" fill={markerFill} stroke="#222831" strokeWidth="2.2" />
            <polygon points="-4,-10 4,-10 0,-3" fill="#222831" />
            <text
              y="-15"
              textAnchor="middle"
              fontSize="6.2"
              fontWeight="800"
              fill={state.transport === 'bus' || state.transport === 'bike' ? '#FFF4DC' : '#222831'}
            >
              {getVehicleBadge(state.transport)}
            </text>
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
