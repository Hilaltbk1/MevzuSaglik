import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Lock, User } from "lucide-react";
import { LogoMark } from "@/components/landing/Logo";
import { Link } from "react-router-dom";
const EASE = [0.16, 1, 0.3, 1];

export function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next");
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [needs2FA, setNeeds2FA] = useState(false);
  const [code, setCode] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (needs2FA && !code.trim()) { toast.error("Doğrulama kodunu girin"); return; }
    if (!formData.username || !formData.password) {
      toast.error("Kullanıcı adı ve parola zorunludur");
      return;
    }

    setIsLoading(true);

    try {

      const result = await login(formData.username, formData.password, needs2FA ? code : undefined);

      if (result?.needs2FA) {
        setNeeds2FA(true);
        toast.info("2FA etkin: doğrulama kodunuzu girin");
      } else if (result.success) {
        toast.success("Giriş başarılı! Yönlendiriliyorsunuz...");
        const role = result.data?.role;
        setTimeout(() => {
          // Oturum dusup girise donulmustu ise once kaldigin sayfaya don
          if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
            navigate(nextPath, { replace: true });
          } else {
            navigate(role === "admin" ? "/admin?tab=documents" : "/chat", { replace: true });
          }
        }, 500);
      } else {
        toast.error(result.error || "Giriş başarısız");
      }

    } catch (error) {
      toast.error("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--paper)]">
      {/* Background layers */}
      <div className="weave" aria-hidden="true" />
      <div className="blueprint" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* Back button */}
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

      {/* Main content */}
      <div className="relative z-[2] flex min-h-screen items-center justify-center px-6 py-20">
        <div className="w-full max-w-md">
          {/* Logo & Title */}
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
            <p className="font-display text-xl text-[#27272A]">
              Hesabınıza giriş yapın
            </p>
          </motion.div>

          {/* Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
            className="rounded-2xl border border-[var(--hairline)] bg-white/70 p-8 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Username field */}
              <div className="space-y-2">
                <label
                  htmlFor="username"
                  className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"
                >
                  <User size={16} className="text-[var(--burgundy)]" />
                  Kullanıcı Adı
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Kullanıcı adınızı girin"
                  value={formData.username}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"
                >
                  <Lock size={16} className="text-[var(--burgundy)]" />
                  Parola
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Parolanızı girin"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                />
              </div>

              {/* 2FA kodu alani: sadece backend 2fa_required dondururse gorunur */}
              {needs2FA && (
                <div className="space-y-2">
                  <label htmlFor="code" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                    <Lock size={16} className="text-[var(--burgundy)]" />
                    Doğrulama Kodu (6 haneli veya kurtarma kodu)
                  </label>
                  <input id="code" name="code" type="text" autoComplete="one-time-code" inputMode="text" placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} disabled={isLoading} className="w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3.5 text-[15px] tracking-widest text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50" required />
                  <button type="button" onClick={() => { setNeeds2FA(false); setCode(""); }} className="text-xs font-medium text-[var(--burgundy)] underline">← Kodu kaldır, kullanıcı/parola ile devam et</button>
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading}
                className="btn-navy w-full group relative h-[52px] text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="h-5 w-5 animate-spin"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="3"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Giriş yapılıyor...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    {needs2FA ? "Kodu Doğrula" : "Giriş Yap"}
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </span>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 border-t border-[var(--hairline)] pt-6 text-center">
              <p className="text-sm text-[#4C4C54]">
                Hesabınız yok mu?{" "}
                <Link to="/register"className="font-semibold text-[var(--burgundy)]
                transition-colors hover:text-[var(--burgundy-deep)]">Kayıt olun</Link>
              </p>
            </div>
          </motion.div>

          {/* Info text */}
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