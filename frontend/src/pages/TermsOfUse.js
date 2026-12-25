import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/landing/Logo";

const LAST = "25 Aralık 2026";

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl font-semibold text-[#27272A]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[#3F3F46]">{children}</div>
    </section>
  );
}

export function KullanimSartlari() {
  return (
    <div className="min-h-screen bg-[#F7F3EC]">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#27272A] hover:text-[#8A2432]">
          <ArrowLeft size={16} /> Ana Sayfa
        </Link>
        <div className="mt-8 flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <h1 className="font-display text-4xl font-semibold text-[#27272A]">Kullanım Şartları</h1>
        </div>
        <p className="mt-2 text-sm text-[#71717A]">Son güncelleme: {LAST}</p>

        <Section title="1. Hizmetin niteliği">
          <p>
            MevzuSağlık, sağlık mevzuatını bulmanıza ve anlamanıza yardımcı olan bir yapay zeka asistanıdır. Cevaplar
            bilgilendirme amaçlıdır; hukuki danışmanlık yerine geçmez. Kritik kararlarda mevzuatın güncel resmi
            metnine ve uzman görüşüne başvurun.
          </p>
        </Section>

        <Section title="2. Hesap ve sorumluluk">
          <ul className="list-disc space-y-2 pl-5">
            <li>Hesap bilgilerinizi güncel ve doğru tutmak sizin sorumluluğunuzdur.</li>
            <li>Parolanızı kimseyle paylaşmayın; hesabınızdan yapılan işlemlerden siz sorumlusunuz.</li>
            <li>Yüklediğiniz belgelerin içeriğinden ve paylaşma yetkinizden siz sorumlusunuz.</li>
          </ul>
        </Section>

        <Section title="3. Kabul edilebilir kullanım">
          <p>
            Hizmeti kötüye kullanma, başkalarının hesaplarına izinsiz erişme, sistemi aşmaya veya kota sınırlarını
            dolanmaya çalışma, zararlı içerik yükleme ve mevzuata aykırı amaçlarla kullanma yasaktır. İhlalde hesabınız
            kısıtlanabilir veya kapatılabilir.
          </p>
        </Section>

        <Section title="4. Planlar ve ücretlendirme">
          <p>
            Ücretsiz ve ücretli planların özellikleri ve soru limitleri sitede gösterilir. Ücretli abonelikler Stripe
            üzerinden tahsil edilir; iptal ettiğinizde plan dönem sonunda ücretsiz plana döner. Fiyat ve limitler
            önceden duyurularak değiştirilebilir.
          </p>
        </Section>

        <Section title="5. İçerik ve fikri mülkiyet">
          <p>
            Mevzuat metinleri resmi kaynaklara aittir. Platformun arayüzü ve yazılımı üzerindeki haklar hizmet
            sahibine aittir. Yüklediğiniz belgeler size aittir; onları işlemek için gereken ölçüde kullanma izni
            vermiş olursunuz.
          </p>
        </Section>

        <Section title="6. Sorumluluk sınırı">
          <p>
            Hizmet "olduğu gibi" sunulur. Yapay zeka cevapları hatalı veya eksik olabilir; bu cevaba dayanarak alınan
            kararların sorumluluğu kullanıcıya aittir. Yasaların izin verdiği ölçüde dolaylı zararlardan sorumlu
            değiliz.
          </p>
        </Section>

        <Section title="7. Değişiklikler ve uygulanacak hukuk">
          <p>
            Bu şartlar güncellendiğinde yeni metin bu sayfada yayımlanır ve kullanımınız güncel şartları kabul ettiğiniz
            anlamına gelir. Uyuşmazlıklarda Türkiye Cumhuriyeti hukuku uygulanır.
          </p>
        </Section>

        <p className="mt-12 border-t border-[#E5DDD0] pt-6 text-sm text-[#71717A]">
          Ayrıca <Link className="font-semibold text-[#8A2432]" to="/kvkk">KVKK Aydınlatma Metni</Link> ve{" "}
          <Link className="font-semibold text-[#8A2432]" to="/gizlilik">Gizlilik Politikası</Link>'nı da okuyun.
        </p>
      </div>
    </div>
  );
}