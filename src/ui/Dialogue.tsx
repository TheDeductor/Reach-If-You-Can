import { NPCS } from '../data/npcs';
import { useGameStore } from '../store/gameStore';
import { NpcPortrait } from './NpcPortrait';

export function Dialogue() {
  const dialogue = useGameStore((s) => s.dialogue);
  const aiBusy = useGameStore((s) => s.aiBusy);
  const saathiBusy = useGameStore((s) => s.saathiBusy);
  const busy = aiBusy || saathiBusy;
  const npc = NPCS[dialogue.npcId];

  return (
    <footer className="rounded-2xl border-2 border-ink bg-white px-4 py-2.5 shadow-[3px_3px_0_#222831] flex items-center gap-3.5 min-h-[78px]">
      <NpcPortrait npcId={dialogue.npcId} mood={dialogue.mood} size="md" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-ink">{npc.name}</span>
          <span className="text-[11px] font-medium text-ink/55">{npc.role}</span>
          <span className="rounded-full border border-ink/20 bg-cream/70 px-2 py-0.5 text-[9.5px] font-semibold uppercase text-ink/70">
            {dialogue.mood}
          </span>
          {dialogue.tone && (
            <span className="rounded-full border border-ink/30 bg-auto-yellow/40 px-2 py-0.5 text-[9.5px] font-bold uppercase">
              you: {dialogue.tone}
            </span>
          )}
          {busy && (
            <span className="ml-auto text-[10px] font-semibold text-auto-green animate-pulse">
              typing...
            </span>
          )}
          {!busy && dialogue.offline && (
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
