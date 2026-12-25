import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Search, Quote, Clock, BookMarked } from "lucide-react";
import { LogoMark } from "./Logo";
import { MaskLine, EASE } from "./Reveal";
import { demo } from "./demo";

const CHIPS = ["Hemşire nöbet süresi kaç saattir?", "Sağlık çalışanlarının izin hakları", "İlaç ruhsatlandırma süreci"];
const PILLS = [
  { icon: Quote, title: "Her yanıt, kaynağıyla birlikte", stat: "%100 kaynak doğruluğu", text: "Yanıtın altında dayandığı kanun, yönetmelik ve madde numarası tek tek listelenir." },
  { icon: Clock, title: "Saniyeler içinde yanıt", stat: "<5s yanıt süresi", text: "Onlarca sayfa arasında madde aramak yerine sorunuzu yazın. Yanıt ve ilgili maddeler birkaç saniyede gelir." },
  { icon: BookMarked, title: "Güncel mevzuat", stat: "Madde bazında kaynak", text: "Yanıtlar yüklenen mevzuat metinlerine dayanır; güncel metni doğrulamanız için hatırlatma yapılır." },
];
const WORD = ["M", "e", "v", "z", "u"];
const ACCENT = ["S", "a", "ğ", "l", "ı", "k"];

const Emblem = () => {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [18, -18]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-22, 22]), { stiffness: 120, damping: 14 });
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  return (
    <div onMouseMove={onMove} onMouseLeave={() => { mx.set(0); my.set(0); }} className="grid h-20 w-24 shrink-0 place-items-center [perspective:700px] sm:h-32 sm:w-40 lg:h-44 lg:w-56" data-testid="hero-emblem">
      <motion.div style={{ rotateX: rx, rotateY: ry }} initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 1.2, ease: EASE }} className="relative h-full w-full [transform-style:preserve-3d]">
        <LogoMark className="relative h-full w-full" />
      </motion.div>
    </div>
  );
};

const Pill = ({ p, i }) => {
  const Icon = p.icon;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 + i * 0.12, duration: 0.8, ease: EASE }} data-testid={`hero-pill-${i}`} className="group rounded-2xl border border-[#7B1E2E]/20 bg-white/70 p-4 text-left backdrop-blur-md transition-[box-shadow,transform] duration-500 hover:-translate-y-1 hover:shadow-[0_24px_50px_-20px_rgba(10,10,11,0.35)]">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0A0A0B] text-[#D08A97]"><Icon size={16} /></span>
        <span className="text-[15px] font-semibold text-[#0A0A0B]">{p.title}</span>
      </div>
      <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 group-hover:grid-rows-[1fr]">
        <div className="overflow-hidden">
          <p className="pt-3 font-display text-xl font-semibold text-[#7B1E2E]">{p.stat}</p>
          <p className="pt-1 text-sm text-[#3A3A42]">{p.text}</p>
        </div>
      </div>
    </motion.div>
  );
};

export const Hero = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e) => { e.preventDefault(); demo(); };
  return (
    <section id="top" data-testid="hero-section" className="relative pt-36 pb-24 sm:pt-40">
      <div className="hero-glow" />
      <div className="relative mx-auto max-w-[1100px] px-8 text-center lg:px-0">
        <div className="flex items-center justify-center gap-3 sm:gap-5">
        <Emblem />
        <h1 data-testid="hero-title" className="font-logo text-[10.5vw] leading-none text-[#0A0A0B] sm:text-8xl lg:text-[120px]">
          <span className="sr-only">MevzuSağlık</span>
          <span aria-hidden="true" className="inline-flex whitespace-nowrap justify-center">
            {[...WORD, ...ACCENT].map((c, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.12em] -mx-[0.02em] px-[0.02em]">
                <motion.span className={`inline-block ${i >= WORD.length ? "gold-text" : ""}`} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.25 + i * 0.05, ease: EASE }}>{c}</motion.span>
              </span>
            ))}
          </span>
        </h1>
        </div>
        <p className="mx-auto mt-7 max-w-xl font-display text-lg leading-snug text-[#27272A] sm:text-2xl">
          <span className="sm:hidden">
            <MaskLine delay={0.9}>Sorunuzu yazın.</MaskLine>
            <MaskLine delay={0.98}>Yanıtın dayandığı yönetmeliği</MaskLine>
            <MaskLine delay={1.06}>ve maddeyi aynı ekranda inceleyin.</MaskLine>
          </span>
          <span className="hidden sm:block" aria-hidden="true">
            <MaskLine delay={0.9}>Sorunuzu yazın. Yanıtın dayandığı yönetmeliği</MaskLine>
            <MaskLine delay={1.02}>ve maddeyi aynı ekranda inceleyin.</MaskLine>
          </span>
        </p>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.9, ease: EASE }}>
          <form onSubmit={submit} data-testid="hero-search-form" className="search-shell mx-auto mt-10 flex max-w-4xl items-center gap-3 rounded-full p-2.5 pl-6 sm:pl-7">
            <Search size={18} className="shrink-0 text-[#7B1E2E]" />
            <input data-testid="hero-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mevzuat sorunuzu yazın" className="min-w-0 flex-1 bg-transparent py-3 text-[15px] text-[#0A0A0B] outline-none placeholder:text-[#6C6C74] sm:text-base" />
            <button data-testid="hero-search-submit" type="submit" className="btn-navy">Ara</button>
          </form>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {CHIPS.map((c, i) => (
              <button key={c} data-testid={`hero-chip-${i}`} onClick={() => setQ(c)} className="chip">{c}</button>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button data-testid="hero-start-btn" onClick={() => navigate("/register")} className="btn-navy btn-lg group">Kayıt Ol <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></button>
            <a data-testid="hero-how-link" href="#nasil-calisir" className="btn-ghost btn-lg">Nasıl çalışır?</a>
          </div>
          <p className="mt-4 text-sm text-[#4C4C54]">Ücretsiz planla keşfedin · Günde 20 soru</p>
        </motion.div>
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 sm:grid-cols-3">
          {PILLS.map((p, i) => <Pill key={p.title} p={p} i={i} />)}
        </div>
      </div>
    </section>
  );
};