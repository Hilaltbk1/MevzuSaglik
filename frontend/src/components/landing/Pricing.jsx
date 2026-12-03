import { Check } from "lucide-react";
import { Reveal, Eyebrow } from "./Reveal";
import { demo } from "./demo";

const PLANS = [
  { n: "Ücretsiz", p: "0", f: ["Günde 20 soru", "3 sohbet oturumu", "Temel mevzuat erişimi"], c: "Ücretsiz Başla" },
  { n: "Pro", p: "299", hot: true, f: ["Günde 500 soru", "50 sohbet oturumu", "Tam mevzuat erişimi", "10 belge yükleme", "E-posta desteği"], c: "Pro planına geç" },
  { n: "Kurumsal", p: "500", f: ["Sınırsız soru ve oturum", "Özel mevzuat entegrasyonu", "Sınırsız belge yükleme", "7/24 telefon desteği"], c: "Kurumsal planına geç" },
];

export const Pricing = () => (
  <section id="fiyatlar" data-testid="pricing-section" className="relative py-24 lg:py-32">
    <div className="mx-auto max-w-[1100px] px-8 lg:px-0">
      <Reveal>
        <Eyebrow>Fiyatlar</Eyebrow>
        <h2 className="mt-5 font-display text-5xl font-semibold leading-[1.02] text-[#0A0A0B] lg:text-6xl">İhtiyacınız kadar, <em className="gold-text font-medium">yanınızda.</em></h2>
      </Reveal>
      <div className="mt-14 grid items-stretch gap-5 md:grid-cols-3">
        {PLANS.map((pl, i) => (
          <Reveal key={pl.n} delay={i * 0.1} className="h-full">
            <div data-testid={`pricing-card-${i}`} className={`relative flex h-full flex-col rounded-[26px] p-8 transition-transform duration-500 hover:-translate-y-2 ${pl.hot ? "bg-[#0A0A0B] text-[#F1F1F3] shadow-[0_40px_80px_-30px_rgba(10,10,11,0.7)] ring-1 ring-[#7B1E2E]/60" : "border border-[#0A0A0B]/10 bg-white text-[#0A0A0B]"}`}>
              {pl.hot && <span className="absolute -top-3 left-8 rounded-full bg-[#7B1E2E] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white">Önerilen</span>}
              <p className={`text-xs font-bold uppercase tracking-[0.28em] ${pl.hot ? "text-[#D08A97]" : "text-[#7B1E2E]"}`}>{pl.n}</p>
              <p data-testid={`pricing-price-${i}`} className="mt-4 font-display text-6xl font-semibold"><span className="mr-1 font-sans text-4xl font-medium">₺</span>{pl.p}<span className={`ml-1 font-sans text-sm italic ${pl.hot ? "text-[#D4D4D8]" : "text-[#52525B]"}`}>/ay</span></p>
              <ul className="mt-7 flex-1 space-y-3">
                {pl.f.map((f) => <li key={f} className="flex items-center gap-3 text-sm"><Check size={15} className={pl.hot ? "text-[#D08A97]" : "text-[#7B1E2E]"} />{f}</li>)}
              </ul>
              <button data-testid={`pricing-cta-${i}`} onClick={demo} className={`mt-8 w-full justify-center ${pl.hot ? "btn-gold" : "btn-ghost"}`}>{pl.c}</button>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="mt-8 text-sm text-[#3F3F46]">Kurumunuz için hangi planın uygun olduğundan emin değil misiniz? <button data-testid="pricing-contact-link" onClick={demo} className="font-semibold text-[#0A0A0B] underline decoration-[#7B1E2E] underline-offset-4">Bizimle iletişime geçin</button></p>
    </div>
  </section>
);
