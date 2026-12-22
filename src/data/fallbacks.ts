import { ENDINGS } from '../game/endings';
import { getTransportSummary } from '../game/engine';
import {
  BargainDecision,
  EndingId,
  EventId,
  GameState,
  MemoryTag,
  Tone,
} from '../game/state';

export interface ReportResult {
  headline: string;
  story: string;
  tip: string;
}

export function getRajuFallback(decision: BargainDecision, price: number): {
  reply: string;
  tone: Tone;
} {
  switch (decision) {
    case 'accept':
      return {
        reply: `Chalo theek hai, ₹${price} mein chalte hain. Baitho jaldi, exam miss mat karna!`,
        tone: 'neutral',
      };
    case 'counter':
      return {
        reply: `Arre beta, petrol ka bhav dekha hai? ₹${price} se kam mushkil hai.`,
        tone: 'neutral',
      };
    case 'annoyed':
      return {
        reply: `Itna kam? Itne mein toh auto start bhi nahi hota bhai! Sahi daam bolo.`,
        tone: 'neutral',
      };
    case 'final':
      return {
        reply: `Aakhiri daam ₹${price} hai. Jana hai toh baitho, warna doosra rasta dekho.`,
        tone: 'neutral',
      };
  }
}

export function getRajuIntroLine(): string {
  return 'College gate? Seedha ₹180 lagega boss, subah ka rush hai!';
}

export function getRajuWalkAwayLine(): string {
  return 'Jao bhai, paidal hi chalo phir! (3 min gaye)';
}

export function getRohanCallFallback(): string {
  return 'Aa raha hoon, bas paanch minute. Fuel ka ₹50 ready rakhna yaar!';
}

export function getEventFallbackNarration(eventId: EventId, memory: readonly MemoryTag[]): string {
  const rohanNote = memory.includes('paid_rohan')
    ? 'Rohan abhi bhi aadhi neend mein hai — '
    : '';
  const rajuNote = memory.includes('rude_to_raju')
    ? 'Raju thoda chup hai abhi — '
    : memory.includes('polite_to_raju')
      ? 'Raju muskura ke bola — '
      : '';

  switch (eventId) {
    case 'bus_breakdown':
      return 'Bus ke bonnet se smoke nikal raha hai. Driver gusse mein mutter kar raha hai.';
    case 'rail_crossing':
      return `${rajuNote}Door se train ka horn baj gaya — crossing gate neeche gir raha hai!`;
    case 'fuel_low':
      return `${rohanNote}Bike ka fuel needle bilkul red line pe kaamp raha hai.`;
    case 'sudden_rain':
      return 'Aasman achanak kala ho gaya. Tez boondein girne lagi hain!';
    case 'crossing_jam':
      return `${rajuNote || rohanNote}Phatak abhi band hua hai — barricade ke aage lambi line lagi hai!`;
    case 'wrong_direction':
      return 'Ek uncle bade confidence se doosri gali ki taraf ishara kar rahe hain.';
  }
}

export function getChaiFallback(action: 'intro' | 'bought' | 'shortcut', rained: boolean): string {
  switch (action) {
    case 'intro':
      return 'Pehle chai, phir raasta. Jaldi mein ho toh shortcut pooch lo.';
    case 'bought':
      return 'Garam chai + bun pakdo. Energy waapas aa rahi hai!';
    case 'shortcut':
      return rained
        ? 'Peeche wali gali se 8 min lagenge, par baarish se keechad hoga — energy zyada jayegi.'
        : 'Peeche wali gali seedha gate pe nikalti hai — sirf 5 min aur kam thakaan!';
  }
}

export function getKakaFallback(action: 'intro' | 'help' | 'ignore'): string {
  switch (action) {
    case 'intro':
      return 'Beta... zara bataoge, Civil Hospital kis taraf padta hai? Aankhein kamzor hain.';
    case 'help':
      return 'Jeete raho beta. Bhagwan tumhara paper accha karwaye. Main bete ko phone karke batata hoon.';
    case 'ignore':
      return 'Theek hai beta, jaao... main kisi aur se pooch leta hoon.';
  }
}

export function getYadavFallback(
  status: 'on_time' | 'kaka_saves' | 'needs_plea' | 'plea_rejected' | 'too_late',
): string {
  switch (status) {
    case 'on_time':
      return 'Time matlab time. Shaabash, andar jaao aur hall dhoondh lo.';
    case 'kaka_saves':
      return 'Gate band tha... par mere pitaji ka phone aaya tha. Tumne unki madad ki thi. Jaldi andar jaao!';
    case 'needs_plea':
      return '9:30 nikal gaya hai! Gate band ho chuka. Ek baat kehna hai toh bol do, par rule rule hai.';
    case 'plea_rejected':
      return 'Samajh raha hoon beta, par time matlab time. Aaj nahi khul sakta gate.';
    case 'too_late':
      return '9:35 ke baad koi entry nahi. Agli baar time pe nikalna.';
  }
}

export function getSaathiFallback(state: GameState): string {
  const options = getTransportSummary(state).filter((t) => t.available);
  if (state.phase === 'transport' && options.length > 0) {
    const fastest = [...options].sort((a, b) => a.minutes - b.minutes)[0];
    const cheapest = [...options].sort((a, b) => a.energyCost - b.energyCost)[0];
    const fastestText = fastest
      ? `${fastest.label} fastest hai (~${fastest.minutes} min, ${fastest.rupees})`
      : '';
    const energyText =
      cheapest && cheapest.id !== fastest?.id
        ? `, aur ${cheapest.label} mein kam energy lagti hai (-${cheapest.energyCost})`
        : '';
    return `${fastestText}${energyText}. Time left: ${Math.max(0, 80 - state.minutes)} min, cash ₹${state.money}.`;
  }
  if (state.phase === 'chai') {
    const left = Math.max(0, 80 - state.minutes);
    const shortcutNote = state.memory.includes('asked_sharma')
      ? 'Shortcut already unlocked!'
      : 'Shortcut poochhna free (+2 min) hai aur end mein time bachata hai.';
    return `Chai + bun ₹15 (+5 min, +15 energy) agar energy kam hai. ${shortcutNote} (${left} min left)`;
  }
  if (state.phase === 'lastLeg') {
    const tired = state.energy < 25;
    const rained = state.eventId === 'sudden_rain';
    const mainMin = tired ? 15 : 10;
    if (state.memory.includes('asked_sharma')) {
      const scBase = rained ? 8 : 5;
      const scMin = tired ? Math.ceil(scBase * 1.5) : scBase;
      const scE = rained ? 15 : 8;
      return `Main road ${mainMin} min (-10E), Shortcut ${scMin} min (-${scE}E${rained ? ', muddy!' : ''}). Time left: ${Math.max(0, 80 - state.minutes)} min.`;
    }
    return `Main road ${mainMin} min (-10E). Shortcut lock hai kyunki Sharma ji se nahi poocha.`;
  }
  const left = 80 - state.minutes;
  if (left <= 10) {
    return `Sirf ${Math.max(0, left)} min bache hain! Expensive ho par fastest option lo aur battery bacha ke rakho.`;
  }
  return `Abhi ${left} min, ₹${state.money} aur ${state.energy} energy hai. Energy 25 se neeche gayi toh chalna slow ho jayega.`;
}

export function getReportFallback(state: GameState, endingId: EndingId): ReportResult {
  const info = ENDINGS[endingId];
  const picks = state.log.slice(-2).map((l) => l.text);
  const choiceSummary =
    picks.length >= 2
      ? `${picks[0]} Uske baad: ${picks[1]}`
      : picks[0] ?? 'Subah 8:10 baje se race shuru hui thi.';

  return {
    headline: info.title,
    story: choiceSummary,
    tip: endingId === 'gate_band'
      ? 'Tip: Agli baar alarm pe utho ya kisi ki madad karke luck bachao.'
      : 'Tip: Polite bargaining aur Sharma ji ka shortcut har din bacha sakte hain.',
  };
}

