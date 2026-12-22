export type NpcId = 'raju' | 'rohan' | 'sharma' | 'kaka' | 'yadav' | 'saathi' | 'narrator';

export type NpcMood = 'neutral' | 'happy' | 'annoyed' | 'worried' | 'strict';

export interface NpcProfile {
  id: NpcId;
  name: string;
  role: string;
  color: string;
  textColor: string;
  initial: string;
  persona: string;
  sampleLine: string;
}

export const NPCS: Record<NpcId, NpcProfile> = {
  raju: {
    id: 'raju',
    name: 'Raju',
    role: 'Auto driver',
    color: '#F4B400',
    textColor: '#222831',
    initial: 'R',
    persona: 'Chatty, dramatic, fair underneath. Wants a decent fare and respect.',
    sampleLine: 'Arre beta, petrol ka bhav dekha hai?',
  },
  rohan: {
    id: 'rohan',
    name: 'Rohan',
    role: 'Best friend',
    color: '#1F7A4D',
    textColor: '#FFF4DC',
    initial: 'Ro',
    persona: 'Lazy, loyal. Wants fuel money.',
    sampleLine: 'Aa raha hoon, bas paanch minute.',
  },
  sharma: {
    id: 'sharma',
    name: 'Sharma ji',
    role: 'Chai tapri',
    color: '#B5472F',
    textColor: '#FFF4DC',
    initial: 'S',
    persona: 'Calm, knows everything around campus. Always honest about shortcuts.',
    sampleLine: 'Pehle chai, phir raasta.',
  },
  kaka: {
    id: 'kaka',
    name: 'Kaka',
    role: 'Elderly man',
    color: '#6B7280',
    textColor: '#FFF4DC',
    initial: 'K',
    persona: 'Speaks gently and slowly, looking for Civil Hospital.',
    sampleLine: 'Beta, civil hospital kis taraf padega?',
  },
  yadav: {
    id: 'yadav',
    name: 'Guard Yadav',
    role: 'College gate',
    color: '#222831',
    textColor: '#FFF4DC',
    initial: 'Y',
    persona: 'Strict outside, soft inside. Rules must be followed.',
    sampleLine: 'Time matlab time.',
  },
  saathi: {
    id: 'saathi',
    name: 'Saathi',
    role: 'Phone assistant',
    color: '#2563EB',
    textColor: '#FFF4DC',
    initial: 'AI',
    persona: 'Short, practical route trade-off helper.',
    sampleLine: 'Time aur paise dono bachane ke liye options compare karo.',
  },
  narrator: {
    id: 'narrator',
    name: 'City',
    role: 'Morning rush',
    color: '#D97706',
    textColor: '#FFF4DC',
    initial: '!',
    persona: 'Crisp morning narrative.',
    sampleLine: '8:10 AM. Alarm snooze karna bhaari pad gaya.',
  },
};

