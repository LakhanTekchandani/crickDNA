export function HowItWorks() {
  return (
    <section className="bg-[#eae8de] text-[#171c19] px-[max(5vw,calc((100vw-82rem)/2))]">
      <h2 data-reveal="rise" className="mb-8 font-serif text-4xl">From match day to net practice</h2>
      <ol className="grid gap-7 border-t border-[#b7b7aa] pt-6 sm:grid-cols-3">
        {[
          ["Describe your game", "Tell the guided assessment about your role, your experience and a moment you want to improve."],
          ["Find a focus", "Review the reason behind your suggested program, or explore the catalog yourself."],
          ["Take it to the nets", "Pick one observation to revisit after your next innings. Did that first step feel quicker?"],
        ].map(([title, detail]) => <li data-scroll="step" key={title}><h3 className="mb-2 text-xl font-semibold">{title}</h3><p className="text-[#444b47]">{detail}</p></li>)}
      </ol>
    </section>
  );
}
