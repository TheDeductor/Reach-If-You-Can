import { useGameStore } from '../store/gameStore';
import { AudioControls } from './AudioToggle';
import { NpcPortrait } from './NpcPortrait';

export function Title() {
  const startGame = useGameStore((s) => s.startGame);

  return (
    <main className="min-h-screen bg-[#F6F7F8] text-ink flex items-center justify-center p-6">
      <section className="w-full max-w-2xl rounded-2xl border-2 border-ink bg-white p-8 shadow-[8px_8px_0_#222831] text-center">
        <p className="inline-block rounded-full border-2 border-ink bg-auto-yellow px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest">
          8:10 AM · Exam Gate Closes 9:30 AM
        </p>

        {/* Mini cast showcase */}
        <div className="mt-5 flex items-center justify-center gap-3">
          <NpcPortrait npcId="raju" mood="happy" size="md" />
          <NpcPortrait npcId="rohan" mood="worried" size="sm" />
          <NpcPortrait npcId="sharma" mood="neutral" size="sm" />
          <NpcPortrait npcId="kaka" mood="worried" size="sm" />
          <NpcPortrait npcId="yadav" mood="strict" size="md" />
        </div>

        <h1 className="mt-4 text-5xl font-extrabold leading-tight tracking-tight text-ink">
          Reach If You Can
        </h1>
        <p className="mt-1 text-lg font-bold text-brick italic">
          You may never reach
        </p>
        <p className="mt-3 text-base text-ink/80 leading-relaxed max-w-lg mx-auto">
          You overslept. Exam at 9:30. ₹150, a dying phone, and a city that does not care.
          Talk, bargain and choose your way there.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold text-ink/85">
          <span className="rounded-md border-2 border-ink/70 bg-[#F6F7F8] px-3 py-1">₹150 Cash</span>
          <span className="rounded-md border-2 border-ink/70 bg-[#F6F7F8] px-3 py-1">80 Min Left</span>
          <span className="rounded-md border-2 border-ink/70 bg-[#F6F7F8] px-3 py-1">Energy 80</span>
          <span className="rounded-md border-2 border-ink/70 bg-[#F6F7F8] px-3 py-1">Battery 30%</span>
        </div>

        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={startGame}
            className="w-full max-w-xs rounded-xl border-2 border-ink bg-auto-green px-8 py-3 text-lg font-extrabold text-white shadow-[4px_4px_0_#222831] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#222831] cursor-pointer"
          >
            Start Race
          </button>
          <AudioControls />
        </div>
      </section>
    </main>
  );
}
