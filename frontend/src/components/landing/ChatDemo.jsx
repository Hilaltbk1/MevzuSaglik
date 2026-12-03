import { motion } from "framer-motion";
import { FileText, BookOpen, Send } from "lucide-react";
import { Reveal, EASE } from "./Reveal";
import { demo } from "./demo";

const Source = ({ i }) => (
  <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ delay: 0.5 + i * 0.15, duration: 0.7, ease: EASE }} className="flex items-center justify-between gap-3 rounded-xl border border-[#0A0A0B]/10 bg-[#F1F1F3] p-3.5">
    <div className="flex items-center gap-3">
      <FileText size={16} className="text-[#7B1E2E]" />
      <div>
        <p className="text-sm font-semibold text-[#0A0A0B]">İlgili yönetmelik</p>
        <p className="text-xs text-[#52525B]">İlgili madde ve kapsam</p>
      </div>
    </div>
    <button data-testid={`chat-source-btn-${i}`} onClick={demo} className="flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0B] hover:text-[#7B1E2E] transition-colors"><BookOpen size={14} /> Kaynak metni incele</button>
  </motion.div>
);

export const ChatDemo = () => (
  <section data-testid="chat-demo-section" className="relative py-24 lg:py-32">
    <div className="mx-auto grid max-w-[1100px] items-center gap-14 px-8 lg:grid-cols-2 lg:px-0">
      <Reveal>
        <h2 className="font-display text-5xl font-semibold leading-[1.02] text-[#0A0A0B] lg:text-6xl">
          Sorunuzu sorun, <em className="gold-text font-medium">yanıtı kaynağıyla birlikte görün.</em>
        </h2>
        <p className="mt-6 max-w-md text-base text-[#3F3F46] md:text-lg">Her yanıt, dayandığı yönetmelik ve maddeyle gelir. "Kaynak metni incele" ile ilgili metni tek tıkla açın.</p>
      </Reveal>
      <Reveal delay={0.15}>
        <div data-testid="chat-demo-card" className="overflow-hidden rounded-[28px] border border-[#0A0A0B]/10 bg-white shadow-[0_50px_100px_-40px_rgba(10,10,11,0.5)]">
          <div className="flex items-center gap-2 border-b border-[#0A0A0B]/10 px-5 py-3.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7B1E2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#0A0A0B]/30" /><span className="h-2.5 w-2.5 rounded-full bg-[#0A0A0B]/30" />
            <span className="ml-3 font-mono text-xs text-[#52525B]">mevzusaglik / sohbet</span>
          </div>
          <div className="space-y-5 p-5">
            <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-md bg-[#0A0A0B] px-4 py-3 text-sm text-[#F1F1F3]">Sağlık kuruluşlarında ruhsat süreci için hangi mevzuatı incelemeliyim?</div>
            <p className="max-w-[90%] text-sm leading-relaxed text-[#27272A]">İlgili düzenlemeleri kaynaklarıyla birlikte inceleyebilirsiniz. Kuruluş türünü belirterek aramanızı daraltın; kapsamı ve güncelliği kaynak metin üzerinden kontrol edin.</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#7B1E2E]">Kaynaklar · Temsili içerik</p>
            <div className="space-y-3"><Source i={0} /><Source i={1} /></div>
            <div className="flex items-center gap-2 rounded-full border border-[#0A0A0B]/15 py-1.5 pl-4 pr-1.5">
              <input data-testid="chat-demo-input" placeholder="Mevzuatla ilgili sorunuzu yazın..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#71717A]" />
              <button data-testid="chat-demo-send" onClick={demo} className="grid h-8 w-8 place-items-center rounded-full bg-[#0A0A0B] text-[#D08A97]" aria-label="Gönder"><Send size={14} /></button>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  </section>
);
