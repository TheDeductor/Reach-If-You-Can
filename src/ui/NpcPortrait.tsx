import { NPCS, NpcId, NpcMood } from '../data/npcs';

interface NpcPortraitProps {
  npcId: NpcId;
  mood?: NpcMood;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<NpcPortraitProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-16 w-16',
};

function renderEyebrows(mood: NpcMood, stroke: string) {
  switch (mood) {
    case 'annoyed':
      return (
        <>
          <line x1="20" y1="22" x2="28" y2="25" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="44" y1="22" x2="36" y2="25" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'strict':
      return (
        <>
          <line x1="20" y1="23" x2="29" y2="24" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="44" y1="23" x2="35" y2="24" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 'worried':
      return (
        <>
          <line x1="20" y1="25" x2="28" y2="22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="44" y1="25" x2="36" y2="22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'happy':
      return (
        <>
          <path d="M20 24 Q24 20 28 23" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M36 23 Q40 20 44 24" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <line x1="21" y1="23" x2="27" y2="23" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="37" y1="23" x2="43" y2="23" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      );
  }
}

function renderMouth(mood: NpcMood, stroke: string) {
  switch (mood) {
    case 'happy':
      return <path d="M24 41 Q32 49 40 41" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />;
    case 'annoyed':
      return <path d="M25 45 Q32 39 39 45" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />;
    case 'worried':
      return <path d="M25 44 Q28.5 41 32 44 Q35.5 47 39 44" fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />;
    case 'strict':
      return <line x1="25" y1="43" x2="39" y2="43" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />;
    default:
      return <path d="M26 42 Q32 44 38 42" fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />;
  }
}

export function NpcPortrait({ npcId, mood = 'neutral', size = 'md' }: NpcPortraitProps) {
  const npc = NPCS[npcId];
  const ink = '#222831';

  return (
    <div
      className={`shrink-0 ${SIZE_CLASSES[size]} rounded-full border-2 border-ink overflow-hidden shadow-[2px_2px_0_#222831]`}
      style={{ backgroundColor: npc.color }}
      title={`${npc.name} (${mood})`}
      aria-label={`${npc.name} feeling ${mood}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Background halo */}
        <circle cx="32" cy="32" r="30" fill={npc.color} />

        {/* Saathi phone bot */}
        {npcId === 'saathi' ? (
          <>
            <rect x="16" y="12" width="32" height="40" rx="6" fill="#FFF4DC" stroke={ink} strokeWidth="2.5" />
            <rect x="20" y="18" width="24" height="26" rx="3" fill="#DBEAFE" stroke={ink} strokeWidth="1.5" />
            <circle cx="27" cy="29" r="2.5" fill={ink} />
            <circle cx="37" cy="29" r="2.5" fill={ink} />
            <path d="M27 36 Q32 40 37 36" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="48" r="1.8" fill={ink} />
          </>
        ) : npcId === 'narrator' ? (
          <>
            {/* Morning sun & skyline */}
            <circle cx="32" cy="26" r="11" fill="#FFF4DC" stroke={ink} strokeWidth="2.2" />
            <path d="M10 46 L18 46 L18 35 L26 35 L26 46 L32 46 L32 30 L42 30 L42 46 L54 46 L54 64 L10 64 Z" fill={ink} />
            <rect x="35" y="34" width="4" height="4" fill="#F4B400" />
            <rect x="20" y="39" width="3" height="3" fill="#F4B400" />
          </>
        ) : (
          <>
            {/* Character head */}
            <circle
              cx="32"
              cy="34"
              r="18"
              fill={npcId === 'kaka' ? '#E8C5A5' : '#D9A77F'}
              stroke={ink}
              strokeWidth="2.4"
            />

            {/* Hair / caps */}
            {npcId === 'raju' && (
              <path d="M14 29 Q18 14 34 15 Q48 16 50 28 Q42 22 32 22 Q22 22 14 29 Z" fill={ink} />
            )}
            {npcId === 'rohan' && (
              <path d="M13 30 Q14 14 28 13 Q35 10 42 15 Q51 18 50 30 Q43 22 32 21 Q22 21 13 30 Z" fill={ink} />
            )}
            {npcId === 'sharma' && (
              <>
                <path d="M15 28 Q20 15 32 16 Q44 15 49 28 Q42 22 32 22 Q22 22 15 28 Z" fill="#4B5563" />
                <circle cx="32" cy="24" r="1.4" fill="#B5472F" />
              </>
            )}
            {npcId === 'kaka' && (
              <path d="M14 31 Q15 16 32 16 Q49 16 50 31 Q44 23 32 23 Q20 23 14 31 Z" fill="#E5E7EB" stroke={ink} strokeWidth="1.5" />
            )}
            {npcId === 'yadav' && (
              <>
                <path d="M14 26 L50 26 L46 15 Q32 11 18 15 Z" fill="#8D6E4C" stroke={ink} strokeWidth="2.2" />
                <rect x="13" y="25" width="38" height="4" rx="1.5" fill={ink} />
                <circle cx="32" cy="19" r="2.2" fill="#F4B400" stroke={ink} strokeWidth="1" />
              </>
            )}

            {/* Eyebrows reflecting mood */}
            {renderEyebrows(mood, ink)}

            {/* Eyes */}
            {mood === 'happy' ? (
              <>
                <path d="M22 30 Q25 27 28 30" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
                <path d="M36 30 Q39 27 42 30" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="25" cy="30" r="2.3" fill={ink} />
                <circle cx="39" cy="30" r="2.3" fill={ink} />
              </>
            )}

            {/* Glasses for Sharma ji & Kaka */}
            {(npcId === 'sharma' || npcId === 'kaka') && (
              <g fill="none" stroke={ink} strokeWidth="1.8">
                <circle cx="25" cy="30" r="5" />
                <circle cx="39" cy="30" r="5" />
                <line x1="30" y1="30" x2="34" y2="30" />
              </g>
            )}

            {/* Mustaches for Raju & Yadav */}
            {npcId === 'raju' && (
              <path
                d="M21 38 Q26 35 32 38 Q38 35 43 38 Q39 40 32 39 Q25 40 21 38 Z"
                fill={ink}
              />
            )}
            {npcId === 'yadav' && (
              <path
                d="M20 39 Q26 34 32 38 Q38 34 44 39 Q39 41 32 39 Q25 41 20 39 Z"
                fill={ink}
              />
            )}

            {/* Mouth reflecting mood */}
            {renderMouth(mood, ink)}
          </>
        )}
      </svg>
    </div>
  );
}

