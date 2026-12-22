import { EndingId, GATE_CLOSE_MINUTES, GATE_GRACE_MINUTES, GameState } from './state';

export interface EndingInfo {
  id: EndingId;
  title: string;
  subtitle: string;
  stamp: string;
  admitted: boolean;
  tone: 'bad' | 'warm' | 'warn' | 'good';
}

export const ENDINGS: Record<EndingId, EndingInfo> = {
  gate_band: {
    id: 'gate_band',
    title: 'Gate Band',
    subtitle: 'Too late. Guard Yadav closed the iron gate.',
    stamp: 'GATE CLOSED',
    admitted: false,
    tone: 'bad',
  },
  kisi_ne_yaad_rakha: {
    id: 'kisi_ne_yaad_rakha',
    title: 'Kisi Ne Yaad Rakha',
    subtitle: 'Late by minutes — Kaka called his son Yadav, and the gate opened.',
    stamp: 'LATE ENTRY',
    admitted: true,
    tone: 'warm',
  },
  bas_pahunch_gaye: {
    id: 'bas_pahunch_gaye',
    title: 'Bas Pahunch Gaye',
    subtitle: 'You made it inside, barely standing. Take a breath first.',
    stamp: 'ADMITTED',
    admitted: true,
    tone: 'warn',
  },
  mehenga_din: {
    id: 'mehenga_din',
    title: 'Mehenga Din',
    subtitle: 'You reached on time, but your wallet is almost empty.',
    stamp: 'ADMITTED',
    admitted: true,
    tone: 'warn',
  },
  full_marks_timing: {
    id: 'full_marks_timing',
    title: 'Full Marks Timing',
    subtitle: 'On time, money left, energy intact. Solid morning!',
    stamp: 'ADMITTED',
    admitted: true,
    tone: 'good',
  },
};

export function evaluateEnding(state: Pick<GameState, 'minutes' | 'money' | 'energy' | 'memory'>): EndingId {
  const helpedKaka = state.memory.includes('helped_kaka');

  if (
    state.minutes > GATE_GRACE_MINUTES ||
    (state.minutes > GATE_CLOSE_MINUTES && !helpedKaka)
  ) {
    return 'gate_band';
  }

  if (state.minutes > GATE_CLOSE_MINUTES && state.minutes <= GATE_GRACE_MINUTES && helpedKaka) {
    return 'kisi_ne_yaad_rakha';
  }

  if (state.energy < 20) {
    return 'bas_pahunch_gaye';
  }

  if (state.money < 30) {
    return 'mehenga_din';
  }

  return 'full_marks_timing';
}

