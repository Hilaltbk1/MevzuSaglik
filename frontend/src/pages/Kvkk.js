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

export function Kvkk() {
  return (
    <div className="min-h-screen bg-[#F7F3EC]">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#27272A] hover:text-[#8A2432]">
          <ArrowLeft size={16} /> Ana Sayfa
        </Link>
        <div className="mt-8 flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <h1 className="font-display text-4xl font-semibold text-[#27272A]">KVKK Aydınlatma Metni</h1>
        </div>
        <p className="mt-2 text-sm text-[#71717A]">Son güncelleme: {LAST}</p>

        <p className="mt-6 text-[15px] leading-relaxed text-[#3F3F46]">
          Bu Aydınlatma Metni, MevzuSağlık hizmetini kullanırken kişisel verilerinizin 6698 sayılı Kişisel Verilerin
          Korunması Kanunu'na (KVKK) uygun olarak nasıl işlendiğini açıklar.
        </p>

        <Section title="1. Veri sorumlusu">
          <p>
            Kişisel verileriniz, MevzuSağlık hizmetinin işletilmesi kapsamında veri sorumlusu sıfatıyla işlenir.
            İletişim bilgileri hizmetin iletişim sayfasında duyurulur; bu metin güncellendikçe iletişim bilgileri de
            güncellenir.
          </p>
        </Section>

        <Section title="2. İşlenen kişisel veriler">
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Hesap bilgileri:</strong> Kullanıcı adı, e-posta adresi (verirseniz), parola özeti (şifreli saklanır, düz metin saklanmaz), iki faktörlü doğrulama ayarları.</li>
            <li><strong>Kullanım verileri:</strong> Sorduğunuz sorular, sohbet geçmişiniz, yüklediğiniz belgeler (yalnızca siz veya sistem erişebilir).</li>
            <li><strong>Teknik veriler:</strong> Oturum bilgileri, IP ve istek zamanları, hata ve performans kayıtları.</li>
            <li><strong>Ödeme verileri:</strong> Abonelik plan bilgileri. Kart bilgileri tarafımızca saklanmaz; ödeme Stripe üzerinden işlenir.</li>
          </ul>
        </Section>

        <Section title="3. İşleme amacı ve hukuki sebep">
          <ul className="list-disc space-y-2 pl-5">
            <li>Hesabınızı oluşturmak ve hizmeti sunmak - sözleşmenin kurulması ve ifası.</li>
            <li>Sorularınızı cevaplamak ve belgenizi işlemek - sözleşmenin ifası / meşru menfaat.</li>
            <li>Güvenlik, kötüye kullanımın önlenmesi ve kota takibi - meşru menfaat ve hukuki yükümlülük.</li>
            <li>Abonelik ve faturalandırma - sözleşmenin ifası ve hukuki yükümlülük.</li>
          </ul>
        </Section>

        <Section title="4. Aktarım">
          <p>
            Verileriniz, hizmetin çalışması için gerekli kapsamda şu alıcılara aktarılabilir: barındırma ve veritabanı
            hizmeti sağlayıcılarına, yapay zeka cevap üretimi için işlenen soru içeriği bakımından model
            sağlayıcısına, e-posta gönderimi için e-posta sağlayıcısına ve ödeme için Stripe'a. Bu aktarımlar, ilgili
            hizmetlerin kendi gizlilik ve güvenlik standartlarına tabidir.
          </p>
        </Section>

        <Section title="5. Saklama süresi">
          <p>
            Hesap bilgileriniz hesabınız aktif kaldıkça saklanır. Sohbet ve belge verileriniz siz silmedikçe veya
            hesabınızı kapatmadıkça sistemde kalır. Hukuki yükümlülük gerektiren kayıtlar (fatura vb.) mevzuatta
            öngörülen süre boyunca saklanır.
          </p>
        </Section>

        <Section title="6. Haklarınız">
          <p>
            KVKK m.11 kapsamında; verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme,
            düzeltilmesini veya silinmesini isteme, aktarıldığı kişileri öğrenme ve itiraz etme haklarına sahipsiniz.
            Talebinizi hesabınız üzerinden veya hizmetin iletişim kanallarından iletebilirsiniz.
          </p>
        </Section>

        <Section title="7. Güvenlik önlemleri">
          <p>
            Parolalar güçlü özetleme ile saklanır, iki faktörlü doğrulama desteklenir, veritabanı erişimi satır
            düzeyinde güvenlik ve hizmet anahtarlarıyla korunur, yüklenen belgeler sahiplik kontrolüyle sunulur.
          </p>
        </Section>

        <p className="mt-12 border-t border-[#E5DDD0] pt-6 text-sm text-[#71717A]">
          Ayrıca <Link className="font-semibold text-[#8A2432]" to="/gizlilik">Gizlilik Politikası</Link> ve{" "}
          <Link className="font-semibold text-[#8A2432]" to="/kullanim-sartlari">Kullanım Şartları</Link>'nı da okuyun.
        </p>
      </div>
    </div>
  );
}