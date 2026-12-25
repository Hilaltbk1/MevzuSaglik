import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Reveal } from "./Reveal";
import { demo } from "./demo";

const COLS = [
  ["Ürün", [["Özellikler", "#ozellikler"], ["Nasıl Çalışır", "#nasil-calisir"], ["Fiyatlar", "#fiyatlar"]]],
  ["Şirket", [["Mevzu Sağlık", "#top"], ["İletişim", "#top"]]],
];

const LEGAL_COL = ["Yasal", [["KVKK Aydınlatma", "/kvkk"], ["Gizlilik", "/gizlilik"], ["Kullanım Şartları", "/kullanim-sartlari"]]];

export const FinalCta = () => (
  <section data-testid="final-cta-section" className="relative py-28 text-center lg:py-40">
    <Reveal className="mx-auto max-w-[1100px] px-8">
      <h2 className="font-display text-5xl font-semibold leading-[1] text-[#0A0A0B] sm:text-6xl lg:text-[88px]">
        Mevzuatta yolunuzu bulun.<br /><em className="gold-text font-medium">İşinize güvenle odaklanın.</em>
      </h2>
      <button data-testid="final-cta-btn" onClick={demo} className="btn-navy btn-lg group mx-auto mt-12">Ücretsiz Başla <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></button>
      <p className="mt-4 text-sm text-[#52525B]">Günde 20 soruyla keşfedin</p>
    </Reveal>
  </section>
);

export const Footer = () => (
  <footer data-testid="site-footer" className="dark-band relative pt-20 pb-10 text-[#F1F1F3]">
    <div className="mx-auto max-w-[1100px] px-8 lg:px-0">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light testId="footer-logo" />
          <p className="mt-5 max-w-[240px] text-sm text-[#D4D4D8]">Sağlık profesyonelleri için yapay zeka destekli mevzuat asistanı.</p>
        </div>
        {COLS.map(([h, links]) => (
          <div key={h}>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#D08A97]">{h}</p>
            <ul className="mt-5 space-y-3">
              {links.map(([l, href]) => <li key={l}><a href={href} data-testid={`footer-link-${l.toLowerCase().replace(/\s/g, "-")}`} className="link-underline text-sm text-[#E4E4E7]">{l}</a></li>)}
            </ul>
          </div>
        ))}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#D08A97]">{LEGAL_COL[0]}</p>
          <ul className="mt-5 space-y-3">
            {LEGAL_COL[1].map(([l, to]) => (
              <li key={l}>
                <Link to={to} data-testid={`footer-link-${l.toLowerCase().replace(/\s/g, "-")}`} className="link-underline text-sm text-[#E4E4E7]">{l}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-14 rounded-2xl border border-white/10 px-5 py-4 text-sm text-[#D4D4D8]">MevzuSağlık yapay zeka hatalar yapabilir. Kritik kararlar için uzman görüşü alın.</div>
      <div className="mt-8 flex flex-col justify-between gap-3 text-xs text-[#A1A1AA] sm:flex-row">
        <p>© 2026 Mevzu Sağlık. Tüm hakları saklıdır.</p>
        <p>Türkçe · Türkiye</p>
      </div>
    </div>
  </footer>
);