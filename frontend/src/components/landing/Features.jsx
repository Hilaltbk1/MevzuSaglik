import { useRef } from "react";
import { ArrowLeft, ArrowRight, Quote, Clock, History, FileUp, Stethoscope, ShieldCheck, Check, FileText } from "lucide-react";
import { Reveal, Eyebrow } from "./Reveal";

const SourcesMock = () => (
  <div className="space-y-2">
    <p className="text-xs leading-relaxed text-[#27272A]">Devlet memurlarında haftalık çalışma süresi 40 saattir. Nöbet hizmetleri için ek ödeme ayrıca düzenlenmiştir.</p>
    <p className="pt-1 text-[10px] font-bold tracking-[0.2em] text-[#7B1E2E]">KAYNAKLAR</p>
    {[["657 sayılı Devlet Memurları Kanunu", "Madde 99"], ["657 sayılı Devlet Memurları Kanunu", "Madde 178"], ["Sağlık Bakanlığı Nöbet Yönergesi", "Madde 6"]].map(([a, b]) => (
      <div key={b} className="flex justify-between gap-2 rounded-lg border border-[#0A0A0B]/10 bg-white px-2.5 py-1.5 text-[11px]"><span className="truncate text-[#0A0A0B]">{a}</span><span className="shrink-0 font-semibold text-[#7B1E2E]">{b}</span></div>
    ))}
  </div>
);
const SpeedMock = () => (
  <div>
    <div className="flex justify-between text-xs font-semibold"><span className="text-[#0A0A0B]">Yanıt hazırlanıyor</span><span className="text-[#7B1E2E]">3,2 sn</span></div>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0A0A0B]/10"><div className="progress-fill h-full rounded-full bg-gradient-to-r from-[#0A0A0B] to-[#7B1E2E]" /></div>
    <p className="mt-3 flex items-center gap-2 text-xs text-[#27272A]"><Check size={13} className="text-[#7B1E2E]" /> 3 ilgili madde bulundu</p>
  </div>
);
const HistoryMock = () => (
  <div className="space-y-1">
    {[["Özel hastane ruhsat süreci", "Bugün"], ["Hemşire nöbet süresi", "Dün"], ["Yıllık izin hakları", "Pzt"]].map(([a, b], i) => (
      <div key={a} className={`flex justify-between rounded-lg px-3 py-2 text-xs ${i === 0 ? "bg-white border border-[#0A0A0B]/10 font-semibold" : ""}`}><span className="text-[#0A0A0B]">{a}</span><span className="text-[#52525B]">{b}</span></div>
    ))}
  </div>
);
const DocsMock = () => (
  <div className="space-y-2">
    {["Kurum içi yönerge.pdf", "Nöbet yönergesi.pdf"].map((f) => (
      <div key={f} className="flex items-center justify-between rounded-lg border border-[#0A0A0B]/10 bg-white px-3 py-2 text-xs font-semibold text-[#0A0A0B]"><span className="flex items-center gap-2"><FileText size={13} className="text-[#7B1E2E]" />{f}</span><Check size={13} className="text-[#7B1E2E]" /></div>
    ))}
    <div className="rounded-lg border border-dashed border-[#0A0A0B]/30 py-2 text-center text-xs text-[#52525B]">+ Belge yükle</div>
  </div>
);
const TagsMock = () => (
  <div className="flex flex-wrap gap-2">
    {["Sağlık kuruluşları", "Sağlık meslekleri", "Hasta hakları", "Halk sağlığı"].map((t) => <span key={t} className="rounded-full border border-[#0A0A0B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0B]">{t}</span>)}
  </div>
);
const SecureMock = () => (
  <div className="grid place-items-center py-2 text-center">
    <span className="grid h-12 w-12 place-items-center rounded-full bg-[#0A0A0B] text-[#D08A97]"><ShieldCheck size={20} /></span>
    <p className="mt-3 text-xs font-semibold text-[#0A0A0B]">Yalnızca sizin hesabınız</p>
    <p className="text-[11px] text-[#52525B]">Sohbetler ve belgeler korunur</p>
  </div>
);

const CARDS = [
  { icon: Quote, t: "Her yanıt, kaynağıyla birlikte", d: "Yanıtın altında dayandığı kanun, yönetmelik ve madde numarası tek tek listelenir. Neye dayandığını her zaman görürsünüz.", M: SourcesMock },
  { icon: Clock, t: "Saniyeler içinde yanıt", d: "Onlarca sayfa arasında madde aramak yerine sorunuzu yazın. Yanıt ve ilgili maddeler birkaç saniyede gelir.", M: SpeedMock },
  { icon: History, t: "Sohbet geçmişi", d: "Tüm sorularınız kaydedilir. İstediğiniz zaman eski bir sohbete dönüp kaldığınız yerden devam edin.", M: HistoryMock },
  { icon: FileUp, t: "Kurum belgeleriniz", d: "İç yönerge ve talimatlarınızı yükleyin; yanıtlarda mevzuatla birlikte kaynak olarak gösterilsin.", M: DocsMock },
  { icon: Stethoscope, t: "Sağlık mevzuatına odaklı", d: "Sağlık kuruluşları, meslekler ve hasta hakları için tasarlandı.", M: TagsMock },
  { icon: ShieldCheck, t: "Güvenli çalışma alanı", d: "Sohbet ve belgeleriniz yalnızca sizin hesabınızdan erişilebilir.", M: SecureMock },
];

export const Features = () => {
  const track = useRef(null);
  const go = (dir) => track.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  return (
    <section id="ozellikler" data-testid="features-section" className="relative py-24 lg:py-32">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-8 px-8 lg:flex-row lg:items-end lg:justify-between lg:px-0">
        <Reveal>
          <Eyebrow>Özellikler</Eyebrow>
          <h2 className="mt-5 max-w-xl font-display text-5xl font-semibold leading-[1.02] text-[#0A0A0B] lg:text-6xl">Mevzuat araştırması için ihtiyacınız olan <em className="gold-text font-medium">her şey.</em></h2>
          <p className="mt-5 max-w-md text-base text-[#3F3F46] md:text-lg">Soru sormaktan kaynağı doğrulamaya kadar her adım, tek bir sade çalışma alanında.</p>
        </Reveal>
        <div className="flex gap-3">
          <button data-testid="features-prev-btn" onClick={() => go(-1)} className="arrow-btn" aria-label="Önceki"><ArrowLeft size={18} /></button>
          <button data-testid="features-next-btn" onClick={() => go(1)} className="arrow-btn" aria-label="Sonraki"><ArrowRight size={18} /></button>
        </div>
      </div>
      <div ref={track} data-testid="features-track" className="no-scrollbar mt-14 flex snap-x snap-mandatory scroll-px-8 gap-5 overflow-x-auto px-8 pb-6 lg:px-[max(2rem,calc((100vw-1100px)/2))]">
        {CARDS.map(({ icon: Icon, t, d, M }, i) => (
          <article key={t} data-testid={`feature-card-${i}`} className="feature-card group w-[82vw] max-w-[340px] shrink-0 snap-start rounded-[26px] border border-[#0A0A0B]/10 bg-white p-6">
            <div className="h-[210px] overflow-hidden rounded-2xl bg-[#F1F1F3] p-4 transition-transform duration-700 group-hover:scale-[1.02]"><M /></div>
            <div className="mt-6 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0A0A0B] text-[#D08A97]"><Icon size={17} /></span>
              <h3 className="font-display text-2xl font-semibold text-[#0A0A0B]">{t}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#3F3F46]">{d}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
