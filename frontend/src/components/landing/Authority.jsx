import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link2, Compass, Scale, Sparkles } from "lucide-react";
import { Reveal, Eyebrow } from "./Reveal";

const ITEMS = [
  { icon: Link2, t: "Kaynağı görün", d: "Yönetmelik ve madde bağlantıları" },
  { icon: Compass, t: "Bağlamı inceleyin", d: "Yanıttan ilgili kaynak metne geçiş" },
  { icon: Scale, t: "Kararı siz verin", d: "Uzman değerlendirmenize destek" },
  { icon: Sparkles, t: "Daha az arama, daha çok netlik.", d: "Saatler süren taramayı saniyelere indirin" },
];

export const Authority = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  return (
    <section ref={ref} data-testid="authority-section" className="dark-band relative py-24 lg:py-32">
      <div className="mx-auto grid max-w-[1100px] items-center gap-16 px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-0">
        <Reveal className="relative">
          <div className="arch-frame relative aspect-[4/5] overflow-hidden">
            <motion.img style={{ y, scale: 1.25 }} src="/images/hekim.jpeg" alt="Mevzuat metnini inceleyen hekim" data-testid="authority-image" className="absolute inset-0 h-full w-full object-cover grayscale-[35%] contrast-110" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,transparent_30%,rgba(17,17,19,0.75)_100%)]" />
          </div>
          <div className="absolute inset-0 arch-frame pointer-events-none ring-1 ring-[#7B1E2E]/60 translate-x-3 translate-y-3" />
          <div data-testid="authority-quote-card" className="absolute -bottom-6 right-0 max-w-[230px] rounded-2xl bg-[#F1F1F3] p-4 shadow-2xl sm:-right-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7B1E2E]">Resmî Gazete · Madde 39</p>
            <p className="mt-2 font-display text-lg font-semibold leading-tight text-[#0A0A0B]">Yanıtın her cümlesi, dayandığı hükme bağlanır.</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Eyebrow light>Yanıttan kaynağa, tek bir akışta.</Eyebrow>
          <h2 className="mt-5 font-display text-5xl font-semibold leading-[1] text-[#F1F1F3] lg:text-7xl">
            Her Yanıt,<br /><em className="gold-text-light font-medium">Resmî Kaynağıyla.</em>
          </h2>
          <p className="mt-6 max-w-md text-base text-[#D4D4D8] md:text-lg">Tahmin değil, dayanak. Her yanıtın altında ilgili kanun, yönetmelik ve madde açıkça yazılır.</p>
          <ul className="mt-10 border-t border-white/10">
            {ITEMS.map(({ icon: Icon, t, d }, i) => (
              <li key={t} data-testid={`authority-item-${i}`} className="group flex items-center gap-5 border-b border-white/10 py-5 transition-[padding] duration-500 hover:pl-3">
                <span className="font-mono text-xs text-[#7B1E2E]">0{i + 1}</span>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#7B1E2E]/40 text-[#D08A97] transition-colors duration-500 group-hover:bg-[#7B1E2E] group-hover:text-[#0A0A0B]"><Icon size={17} /></span>
                <div>
                  <p className="font-display text-2xl font-semibold text-[#F1F1F3]">{t}</p>
                  <p className="text-sm text-[#A1A1AA]">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
};
