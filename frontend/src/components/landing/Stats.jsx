import { Reveal } from "./Reveal";

const STATS = [
  { v: "%100", l: "Kaynak doğruluğu" },
  { v: "%0", l: "Halüsinasyon oranı" },
  { v: "<5s", l: "Yanıt süresi" },
];
const WORDS = ["Kanun", "Yönetmelik", "Yönerge", "Tebliğ", "Genelge", "Resmî Gazete", "Madde", "Fıkra"];

export const Stats = () => (
  <section data-testid="stats-section" className="relative py-16">
    <div className="mx-auto grid max-w-[1100px] gap-10 px-8 sm:grid-cols-3 lg:px-0">
      {STATS.map((s, i) => (
        <Reveal key={s.l} delay={i * 0.1} className="border-t border-[#7B1E2E]/40 pt-6">
          <p data-testid={`stat-value-${i}`} className="font-display text-6xl font-semibold text-[#0A0A0B] lg:text-7xl">{s.v}</p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.28em] text-[#7B1E2E]">{s.l}</p>
        </Reveal>
      ))}
    </div>
    <div data-testid="editorial-marquee" className="marquee mt-16 border-y border-[#7B1E2E]/25 py-3">
      <div className="marquee-track">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
            {WORDS.map((w) => (
              <span key={w + k} className="flex items-center font-display text-xl text-[#0A0A0B] sm:text-2xl">
                <span className="px-5">{w}</span>
                <span className="text-base not-italic text-[#7B1E2E]">§</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  </section>
);
