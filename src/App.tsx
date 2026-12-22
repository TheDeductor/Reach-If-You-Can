export default function App() {
  return (
    <main className="min-h-screen bg-cream text-ink flex items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-2xl border-2 border-ink bg-white/90 p-8 shadow-[6px_6px_0_#222831] text-center">
        <p className="inline-block rounded-full border border-ink bg-auto-yellow px-3 py-1 text-xs font-semibold uppercase tracking-widest">
          8:10 AM · Exam Gate Closes 9:30 AM
        </p>
        <h1 className="mt-4 text-5xl font-extrabold leading-tight tracking-tight text-ink">
          Reach If You Can
        </h1>
        <p className="mt-1 text-lg font-semibold text-brick italic">
          You may never reach
        </p>
        <p className="mt-4 text-base text-ink/80">
          You overslept. Exam at 9:30. ₹150, a dying phone, and a city that does not care.
          Talk, bargain and choose your way there.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3 text-xs font-medium text-ink/70">
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">₹150</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">80 min</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">Energy 80</span>
          <span className="rounded-md border border-ink/30 bg-cream px-2.5 py-1">Battery 30%</span>
        </div>
        <button
          type="button"
          className="mt-8 rounded-xl border-2 border-ink bg-auto-green px-8 py-3 text-lg font-bold text-cream shadow-[4px_4px_0_#222831] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#222831] cursor-pointer"
        >
          Start (Coming in Block 2)
        </button>
      </section>
    </main>
  );
}

