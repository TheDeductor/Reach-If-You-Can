import { useEffect, useState } from 'react';

const AUDIO_PREFS_KEY = 'reach-if-you-can-audio-v1';

export interface AudioPrefs {
  sfxMuted: boolean;
  ttsMuted: boolean;
}

const DEFAULT_PREFS: AudioPrefs = {
  sfxMuted: false,
  ttsMuted: false,
};

type Listener = (prefs: AudioPrefs) => void;

const listeners = new Set<Listener>();
let currentPrefs: AudioPrefs = loadPrefs();

function loadPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      sfxMuted: Boolean(parsed.sfxMuted),
      ttsMuted: Boolean(parsed.ttsMuted),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs: AudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors (private browsing, quota, etc.)
  }
}

function emit(): void {
  for (const fn of listeners) {
    fn(currentPrefs);
  }
}

export function getAudioPrefs(): AudioPrefs {
  return currentPrefs;
}

export function setSfxMuted(muted: boolean): void {
  currentPrefs = { ...currentPrefs, sfxMuted: muted };
  savePrefs(currentPrefs);
  emit();
}

export function setTtsMuted(muted: boolean): void {
  currentPrefs = { ...currentPrefs, ttsMuted: muted };
  savePrefs(currentPrefs);
  emit();
}

export function toggleSfxMuted(): void {
  setSfxMuted(!currentPrefs.sfxMuted);
}

export function toggleTtsMuted(): void {
  setTtsMuted(!currentPrefs.ttsMuted);
}

export function subscribeAudioPrefs(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useAudioPrefs(): AudioPrefs {
  const [prefs, setPrefs] = useState<AudioPrefs>(currentPrefs);
  useEffect(() => {
    setPrefs(currentPrefs);
    return subscribeAudioPrefs(setPrefs);
  }, []);
  return prefs;
}
