import { NPCS } from '../data/npcs';
import { useGameStore } from '../store/gameStore';

export function Dialogue() {
  const dialogue = useGameStore((s) => s.dialogue);
  const aiBusy = useGameStore((s) => s.aiBusy);
  const npc = NPCS[dialogue.npcId];

  return (
    <footer className="rounded-xl border-2 border-ink bg-white px-4 py-3 shadow-[3px_3px_0_#222831] flex items-center gap-3.5 min-h-[78px]">
      <div
        className="shrink-0 h-12 w-12 rounded-full border-2 border-ink flex items-center justify-center font-extrabold text-sm"
        style={{ backgroundColor: npc.color, color: npc.textColor }}
        aria-label={npc.name}
      >
        {npc.initial}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-ink">{npc.name}</span>
          <span className="text-[11px] font-medium text-ink/55">{npc.role}</span>
          {dialogue.tone && (
            <span className="rounded-full border border-ink/30 bg-cream px-2 py-0.5 text-[10px] font-bold uppercase">
              {dialogue.tone}
            </span>
          )}
          {aiBusy && (
            <span className="ml-auto text-[10px] font-semibold text-auto-green animate-pulse">
              typing...
            </span>
          )}
          {!aiBusy && dialogue.offline && (
            <span
              className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-ink/60"
              title="Written fallback line (offline/no API key)"
            >
              <span className="h-2 w-2 rounded-full bg-brick/75" />
              offline line
            </span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-ink/90 leading-snug">{dialogue.line}</p>
      </div>
    </footer>
  );
}

