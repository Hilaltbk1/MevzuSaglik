import { motion } from "framer-motion";
import { Reveal, Eyebrow, EASE } from "./Reveal";

const STEPS = [
  { t: "Sorunuzu yazın", d: "Karşılaştığınız durumu günlük dilinizle, kısa ve net bir soru olarak yazın." },
  { t: "Yapay zeka mevzuatı tarar", d: "Yüklenen mevzuat metinleri ve kurum belgeleriniz içinde ilgili maddeler bulunur." },
  { t: "Kaynaklı yanıtı inceleyin", d: "Yanıtı, dayandığı yönetmelik ve maddeyle birlikte okuyun; kaynak metni tek tıkla açın." },
];

export const HowItWorks = () => (
  <section id="nasil-calisir" data-testid="how-section" className="relative py-24 lg:py-32">
    <div className="mx-auto max-w-[1100px] px-8 lg:px-0">
      <Reveal>
        <Eyebrow>Nasıl Çalışır?</Eyebrow>
        <h2 className="mt-5 font-display text-5xl font-semibold leading-[1.02] text-[#0A0A0B] lg:text-6xl">Bir soru. <em className="gold-text font-medium">Üç sade adım.</em></h2>
      </Reveal>
      <Reveal delay={0.1}>
        <div data-testid="how-band" className="arrow-band mt-14 grid gap-10 bg-[#0A0A0B] p-8 sm:p-12 lg:grid-cols-3 lg:gap-0 lg:pr-36">
          {STEPS.map((s, i) => (
            <motion.div key={s.t} data-testid={`how-step-${i}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: EASE }} className={`lg:px-8 ${i ? "border-t border-white/10 pt-10 lg:border-l lg:border-t-0 lg:pt-0" : "lg:pl-0"}`}>
              <p className="font-display text-8xl font-semibold leading-none gold-text-light">{i + 1}</p>
              <h3 className="mt-6 font-display text-3xl font-semibold text-[#F1F1F3]">{s.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8]">{s.d}</p>
            </motion.div>
          ))}
        </div>
      </Reveal>
    </div>
  </section>
);
