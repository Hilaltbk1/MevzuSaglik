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

export function Gizlilik() {
  return (
    <div className="min-h-screen bg-[#F7F3EC]">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#27272A] hover:text-[#8A2432]">
          <ArrowLeft size={16} /> Ana Sayfa
        </Link>
        <div className="mt-8 flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <h1 className="font-display text-4xl font-semibold text-[#27272A]">Gizlilik Politikası</h1>
        </div>
        <p className="mt-2 text-sm text-[#71717A]">Son güncelleme: {LAST}</p>

        <Section title="1. Hangi bilgileri topluyoruz?">
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Hesap:</strong> Kullanıcı adı, e-posta (isteğe bağlı), parolanızın şifreli özeti, 2FA ayarları.</li>
            <li><strong>İçerik:</strong> Sorularınız, sohbet geçmişiniz, yüklediğiniz belgeler.</li>
            <li><strong>Teknik:</strong> Oturum çerezi/jetonu, IP, tarayıcı ve istek kayıtları, performans ölçümleri.</li>
            <li><strong>Ödeme:</strong> Plan bilgisi; kart verisi Stripe'ta tutulur, bizde saklanmaz.</li>
          </ul>
        </Section>

        <Section title="2. Bilgileri ne için kullanıyoruz?">
          <p>
            Hesabınızı yönetmek, sorularınızı mevzuat kaynaklarına dayalı cevaplamak, belgelerinizi yalnızca sizin
            erişiminize sunmak, kota ve güvenliği takip etmek, aboneliğinizi işletmek ve hizmeti iyileştirmek için
            kullanırız. Verilerinizi reklam için satmayız.
          </p>
        </Section>

        <Section title="3. Yapay zeka ve üçüncü taraflar">
          <p>
            Cevap üretimi için sorunuz ve ilgili mevzuat parçaları model sağlayıcıya gönderilir. Belgeleriniz, siz bu
            özelliği kullanmadıkça üçüncü taraflarla paylaşılmaz. Barındırma, veritabanı, e-posta ve ödeme
            sağlayıcıları yalnızca hizmetin çalışması için gerekli ölçüde veri işler.
          </p>
        </Section>

        <Section title="4. Çerezler ve benzer teknolojiler">
          <p>
            Oturumunuzu açık tutmak için gerekli çerez/yerel depolama kullanılır. Analitik amaçlı kayıtlar
            anonimleştirilmiş performans ölçümü içindir; profil oluşturma veya çapraz site takibi yapılmaz.
          </p>
        </Section>

        <Section title="5. Saklama ve silme">
          <p>
            Sohbetlerinizi ve belgelerinizi silebilirsiniz; hesabınızı kapattığınızda kişisel verileriniz makul süre
            içinde silinir. Yasal saklama yükümlülüğü olan kayıtlar (ör. fatura) ayrıca tutulur.
          </p>
        </Section>

        <Section title="6. Güvenliğiniz">
          <p>
            Aktarımlar HTTPS ile korunur, parolalar geri döndürülemez özetle saklanır, iki faktörlü doğrulama
            önerilir. Yine de internet üzerinden hiçbir aktarım yüzde yüz güvenli değildir.
          </p>
        </Section>

        <Section title="7. Çocuklar">
          <p>
            Hizmet sağlık profesyonellerine yöneliktir ve 18 yaş altı kullanıcılar için değildir.
          </p>
        </Section>

        <p className="mt-12 border-t border-[#E5DDD0] pt-6 text-sm text-[#71717A]">
          Ayrıca <Link className="font-semibold text-[#8A2432]" to="/kvkk">KVKK Aydınlatma Metni</Link> ve{" "}
          <Link className="font-semibold text-[#8A2432]" to="/kullanim-sartlari">Kullanım Şartları</Link>'nı da okuyun.
        </p>
      </div>
    </div>
  );
}