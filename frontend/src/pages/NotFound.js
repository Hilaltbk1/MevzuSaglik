import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/landing/Logo";

export function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F3EC]">
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <div className="flex justify-center">
          <LogoMark className="h-16 w-16" />
        </div>
        <p className="mt-8 font-mono text-sm tracking-widest text-[#8A2432]">404</p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#27272A]">Sayfa bulunamadı</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[#3F3F46]">
          Aradığınız sayfa taşınmış veya silinmiş olabilir. Adresi kontrol edip tekrar deneyin ya da ana sayfadan devam edin.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#27272A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8A2432]"
        >
          <ArrowLeft size={16} /> Ana Sayfaya Dön
        </Link>
      </div>
    </div>
  );
}