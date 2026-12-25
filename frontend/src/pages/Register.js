import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Lock, User, Mail } from "lucide-react";
import { LogoMark } from "@/components/landing/Logo";

const EASE = [0.16, 1, 0.3, 1];

export function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    password2: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.username || !formData.password) {
      toast.error("Kullanıcı adı ve parola zorunludur");
      return;
    }
    if (formData.password !== formData.password2) {
      toast.error("Parolalar eşleşmiyor");
      return;
    }
    if (!agreed) {
      toast.error("Devam etmek için KVKK Aydınlatma Metni ve Kullanım Şartları'nı kabul edin");
      return;
    }

    setIsLoading(true);
    try {
      const { authAPI } = await import("@/lib/api");
      await authAPI.register({
        user_name: formData.username,
        email: formData.email || undefined,
        password: formData.password,
      });

      // Kayit basarili -> otomatik giris (anahtarlar AuthContext tarafinda yazilir)
            const result = await login(formData.username, formData.password);

      if (result.success) {
        toast.success("Kayıt tamamlandı! Yönlendiriliyorsunuz...");
        const role = result.data?.role;
        setTimeout(() => navigate(role === "admin" ? "/admin" : "/chat"), 500);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Kayıt başarısız oldu");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--paper)]">
      <div className="weave" aria-hidden="true" />
      <div className="blueprint" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="absolute left-8 top-8 z-10"
      >
        <button
          onClick={() => navigate("/")}
          className="group flex items-center gap-2 text-sm font-medium text-[var(--ink)] transition-colors hover:text-[var(--burgundy)]"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
          Ana Sayfa
        </button>
      </motion.div>

      <div className="relative z-[2] flex min-h-screen items-center justify-center px-6 py-20">
        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            className="mb-10 text-center"
          >
            <div className="mx-auto mb-6 flex h-24 w-28 items-center justify-center">
              <LogoMark className="h-full w-full" />
            </div>
            <h1 className="font-logo text-5xl text-[var(--ink)] mb-3">
              Mevzu<span className="gold-text">Sağlık</span>
            </h1>
            <p className="font-display text-xl text-[#27272A]">Hesabınızı oluşturun</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
            className="rounded-2xl border border-[var(--hairline)] bg-white/70 p-8 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md"
          >
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="username" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <User size={16} className="text-[var(--burgundy)]" />
                  Kullanıcı Adı
                </label>
                <input id="username" name="username" type="text" placeholder="Kullanıcı adınızı girin"
                  value={formData.username} onChange={handleChange} disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required />
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <Mail size={16} className="text-[var(--burgundy)]" />
                  E-posta (isteğe bağlı)
                </label>
                <input id="email" name="email" type="email" placeholder="ornek@mail.com"
                  value={formData.email} onChange={handleChange} disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <Lock size={16} className="text-[var(--burgundy)]" />
                  Parola
                </label>
                <input id="password" name="password" type="password" placeholder="Parolanızı girin"
                  value={formData.password} onChange={handleChange} disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required />
              </div>

              <div className="space-y-2">
                <label htmlFor="password2" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <Lock size={16} className="text-[var(--burgundy)]" />
                  Parola (tekrar)
                </label>
                <input id="password2" name="password2" type="password" placeholder="Parolanızı tekrar girin"
                  value={formData.password2} onChange={handleChange} disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required />
              </div>

              <label className="flex items-start gap-3 text-sm text-[#4C4C54] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  disabled={isLoading}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#8A2432]"
                />
                <span>
                  <Link to="/kvkk" target="_blank" rel="noreferrer" className="font-semibold text-[var(--burgundy)] underline">KVKK Aydınlatma Metni</Link>
                  {" "}ve{" "}
                  <Link to="/kullanim-sartlari" target="_blank" rel="noreferrer" className="font-semibold text-[var(--burgundy)] underline">Kullanım Şartları</Link>
                  {" "}ile{" "}
                  <Link to="/gizlilik" target="_blank" rel="noreferrer" className="font-semibold text-[var(--burgundy)] underline">Gizlilik Politikası</Link>
                  'nı okudum, kabul ediyorum.
                </span>
              </label>

              <button type="submit" disabled={isLoading}
                className="btn-navy w-full group relative h-[52px] text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60">
                {isLoading ? "Kayıt yapılıyor..." : (
                  <span className="flex items-center justify-center gap-2">
                    Kayıt Ol
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </span>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--hairline)] pt-6 text-center">
              <p className="text-sm text-[#4C4C54]">
                Hesabınız var mı?{" "}
                <Link to="/login" className="font-semibold text-[var(--burgundy)] transition-colors hover:text-[var(--burgundy-deep)]">
                  Giriş yapın
                </Link>
              </p>
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-6 text-center text-sm text-[#4C4C54]"
          >
            Ücretsiz planla keşfedin · Günde 20 soru
          </motion.p>
        </div>
      </div>
    </div>
  );
}