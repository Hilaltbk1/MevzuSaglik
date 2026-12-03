import { CornerDownRight, Building2, FileText } from "lucide-react";
import { Reveal } from "./Reveal";

export const DocPreview = () => (
  <section data-testid="doc-preview-section" className="relative py-24 lg:py-32">
    <div className="mx-auto grid max-w-[1100px] items-center gap-14 px-8 lg:grid-cols-2 lg:px-0">
      <Reveal>
        <h2 className="font-display text-5xl font-semibold leading-[1.02] text-[#0A0A0B] lg:text-6xl">Bilginin arkasındaki <em className="gold-text font-medium">metne ulaşın</em></h2>
        <p className="mt-5 text-base text-[#3F3F46] md:text-lg">Sadece bir yanıt değil, bakabileceğiniz bir dayanak.</p>
        <div className="mt-10 space-y-7">
          {[[CornerDownRight, "Yanıttan ilgili maddeye", "Atıf yapılan maddenin metni yan panelde, ilgili bölüm vurgulanmış olarak açılır."], [Building2, "Kurumunuzun bilgisi de yanınızda", "Yüklediğiniz iç yönerge ve talimatlar da kaynak olarak gösterilir."]].map(([Icon, t, d], i) => (
            <div key={t} data-testid={`doc-point-${i}`} className="flex gap-4">
              <Icon size={20} className="mt-1 shrink-0 text-[#7B1E2E]" />
              <div><p className="font-display text-2xl font-semibold text-[#0A0A0B]">{t}</p><p className="mt-1 text-sm text-[#3F3F46]">{d}</p></div>
            </div>
          ))}
        </div>
      </Reveal>
      <Reveal delay={0.15}>
        <div data-testid="doc-preview-card" className="paper rotate-[-1.2deg] rounded-[24px] border border-[#0A0A0B]/10 bg-white shadow-[0_50px_100px_-40px_rgba(10,10,11,0.5)] transition-transform duration-700 hover:rotate-0">
          <div className="flex items-center justify-between border-b border-[#0A0A0B]/10 px-6 py-4">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0B]"><FileText size={15} className="text-[#7B1E2E]" /> Kurum içi yönerge.pdf</span>
            <span className="rounded-full bg-[#0A0A0B] px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-[#D08A97]">KURUM BELGESİ</span>
          </div>
          <div className="space-y-5 p-6 font-display text-xl leading-relaxed text-[#0A0A0B] sm:text-[22px]">
            <p className="font-sans text-xs text-[#52525B]">Sayfa 3 · Bölüm 2</p>
            <p className="font-semibold">Bu yönergenin amacı, kurum bünyesindeki iş akışlarına ilişkin usul ve esasları belirlemektir.</p>
            <p className="font-semibold"><mark className="highlight">Yanıtta atıf yapılan bölüm, kaynak metin içinde bu şekilde vurgulanarak gösterilir.</mark> Böylece ilgili hükmü bağlamıyla birlikte okuyabilirsiniz.</p>
            <p className="text-[#71717A]">Diğer hükümler ve ekler…</p>
          </div>
        </div>
        <p className="mt-5 text-xs text-[#52525B]">Arayüz temsili olarak gösterilmiştir; hukuki hüküm içermez.</p>
      </Reveal>
    </div>
  </section>
);
