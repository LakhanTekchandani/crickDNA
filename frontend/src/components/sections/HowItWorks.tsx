export function HowItWorks() {
  return (
    <section className="bg-[#29332b] px-[max(5vw,calc((100vw-82rem)/2))] py-16">
      <h2 className="mb-8 font-serif text-4xl">From match day to net practice</h2>
      <ol className="grid gap-7 border-t border-slate-600 pt-6 sm:grid-cols-3">
        {[
          ["Describe your game", "Tell the guided assessment about your role, your experience and a moment you want to improve."],
          ["Find a focus", "Review the reason behind your suggested program, or explore the catalog yourself."],
          ["Take it to the nets", "Pick one observation to revisit after your next innings. Did that first step feel quicker?"],
        ].map(([title, detail]) => <li key={title}><h3 className="mb-2 text-xl font-semibold">{title}</h3><p className="text-[#e0e3dc]">{detail}</p></li>)}
      </ol>
    </section>
  );
}
