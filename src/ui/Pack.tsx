import { PackItem } from '../game/state';
import { useGameStore } from '../store/gameStore';

interface PackOption {
  id: PackItem;
  title: string;
  effect: string;
  note: string;
  stamp: string;
  accent: string;
}

const PACK_OPTIONS: readonly PackOption[] = [
  {
    id: 'powerbank',
    title: 'Power Bank',
    effect: '+40% Battery (use once)',
    note: 'Keeps phone maps, Rohan call, and Saathi alive.',
    stamp: 'ITEM 01',
    accent: 'bg-auto-yellow/25',
  },
  {
    id: 'tiffin',
    title: 'Mom’s Tiffin',
    effect: '+25 Energy (use once)',
    note: 'Saves you from slowing down under 25 energy.',
    stamp: 'ITEM 02',
    accent: 'bg-auto-green/15',
  },
  {
    id: 'cash',
    title: 'Extra ₹100 Note',
    effect: 'Start with ₹250 right now',
    note: 'Easier bargaining, auto ride, or emergency petrol.',
    stamp: 'ITEM 03',
    accent: 'bg-brick/15',
  },
];

export function Pack() {
  const pickItem = useGameStore((s) => s.pickItem);
  const actionLock = useGameStore((s) => s.actionLock);

  return (
    <main className="min-h-screen bg-cream text-ink flex items-center justify-center p-6">
      <section className="w-full max-w-4xl">
        <header className="text-center mb-6">
          <p className="inline-block rounded-full border-2 border-ink bg-auto-yellow px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest">
            8:10 AM · At Home
          </p>
          <h1 className="mt-3 text-4xl font-extrabold">Pack ONE thing in your bag</h1>
          <p className="mt-1 text-sm text-ink/75">
            Starting with ₹150, 80 energy, 30% battery, and 80 minutes until the gate locks.
          </p>
        </header>

        <div className="grid grid-cols-3 gap-5">
          {PACK_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={actionLock}
              onClick={() => pickItem(opt.id)}
              className={`bus-ticket bus-ticket-on-cream group text-left rounded-xl ${opt.accent} p-5 disabled:opacity-60 cursor-pointer flex flex-col justify-between min-h-[210px]`}
            >
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-ink/55">
                  {opt.stamp}
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-ink">{opt.title}</h2>
                <p className="mt-2 inline-block rounded-md border border-ink/40 bg-white/90 px-2.5 py-1 text-xs font-bold text-brick">
                  {opt.effect}
                </p>
                <p className="mt-3 text-sm text-ink/80 leading-relaxed">{opt.note}</p>
              </div>
              <span className="mt-5 inline-flex items-center justify-center rounded-lg border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-cream group-hover:bg-auto-green transition">
                Pack this
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
