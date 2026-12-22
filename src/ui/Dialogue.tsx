import { useEffect, useRef } from 'react';
import { isPlaceholderLine, speakNpcLine } from '../audio/tts';
import { NPCS } from '../data/npcs';
import { useGameStore } from '../store/gameStore';
import { AudioControls } from './AudioToggle';
import { NpcPortrait } from './NpcPortrait';

export function Dialogue() {
  const dialogue = useGameStore((s) => s.dialogue);
  const phase = useGameStore((s) => s.state.phase);
  const eventId = useGameStore((s) => s.state.eventId);
  const aiBusy = useGameStore((s) => s.aiBusy);
  const saathiBusy = useGameStore((s) => s.saathiBusy);
  const busy = aiBusy || saathiBusy;
  const npc = NPCS[dialogue.npcId];
  const lastSpokenRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  const clipHint =
    dialogue.npcId === 'saathi'
      ? phase === 'transport' || phase === 'chai' || phase === 'lastLeg'
        ? `saathi_${phase}`
        : 'saathi_general'
      : phase === 'event' && eventId && (dialogue.npcId === 'narrator' || dialogue.npcId === 'rohan')
        ? `ev_${eventId}`
        : undefined;

  useEffect(() => {
    const key = `${dialogue.npcId}:${dialogue.line}`;
    if (!mountedRef.current) {
      mountedRef.current = true;
      lastSpokenRef.current = key;
      return;
    }
    if (key === lastSpokenRef.current || isPlaceholderLine(dialogue.line)) return;
    lastSpokenRef.current = key;
    speakNpcLine(dialogue.npcId, dialogue.line, { mood: dialogue.mood, clipHint });
  }, [dialogue.npcId, dialogue.line, dialogue.mood, clipHint]);

  return (
    <footer className="rounded-2xl border-2 border-ink bg-white px-4 py-2.5 shadow-[3px_3px_0_#222831] flex items-center gap-3.5 min-h-[78px]">
      <NpcPortrait npcId={dialogue.npcId} mood={dialogue.mood} size="md" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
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
          <div className="ml-auto flex items-center gap-1.5">
            {busy && (
              <span className="text-[10px] font-semibold text-auto-green animate-pulse">
                typing...
              </span>
            )}
            {!busy && dialogue.offline && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-medium text-ink/60"
                title="Written fallback line (offline/no API key)"
              >
                <span className="h-2 w-2 rounded-full bg-brick/75" />
                offline line
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                speakNpcLine(dialogue.npcId, dialogue.line, {
                  force: true,
                  mood: dialogue.mood,
                  clipHint,
                })
              }
              title={`Hear ${npc.name} speak this line`}
              className="rounded-full border border-ink/30 bg-[#F6F7F8] px-2 py-0.5 text-[9.5px] font-bold uppercase text-ink/80 hover:bg-auto-yellow/35 cursor-pointer"
            >
              🔊 Speak
            </button>
            <AudioControls compact />
          </div>
        </div>
        <p className="mt-0.5 text-sm text-ink/90 leading-snug">{dialogue.line}</p>
      </div>
    </footer>
  );
}
