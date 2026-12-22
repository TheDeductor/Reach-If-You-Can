import { toggleSfxMuted, toggleTtsMuted, useAudioPrefs } from '../audio/prefs';
import { playSfx, unlockAudio } from '../audio/sfx';

export function AudioControls({ compact = false }: { compact?: boolean }) {
  const { sfxMuted, ttsMuted } = useAudioPrefs();
  const baseClass = compact
    ? 'inline-flex items-center gap-1 rounded-full border border-ink/30 bg-[#F6F7F8] px-2 py-0.5 text-[9.5px] font-bold uppercase text-ink/80 hover:bg-auto-yellow/35 cursor-pointer'
    : 'inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-[11px] font-bold text-ink shadow-[2px_2px_0_#222831] hover:bg-auto-yellow/35 cursor-pointer';

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          unlockAudio();
          const willUnmute = sfxMuted;
          toggleSfxMuted();
          if (willUnmute) playSfx('click');
        }}
        title={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
        aria-pressed={!sfxMuted}
        className={`${baseClass} ${sfxMuted ? 'opacity-55 line-through' : ''}`}
      >
        <span aria-hidden="true">{sfxMuted ? '🔇' : '🔔'}</span>
        <span>SFX</span>
      </button>
      <button
        type="button"
        onClick={() => {
          unlockAudio();
          toggleTtsMuted();
        }}
        title={ttsMuted ? 'Unmute character voices (TTS)' : 'Mute character voices (TTS)'}
        aria-pressed={!ttsMuted}
        className={`${baseClass} ${ttsMuted ? 'opacity-55 line-through' : ''}`}
      >
        <span aria-hidden="true">{ttsMuted ? '🤐' : '🗣️'}</span>
        <span>Voice</span>
      </button>
    </div>
  );
}
