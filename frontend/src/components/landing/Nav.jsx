import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "@/contexts/AuthContext";

const LINKS = [
  { href: "#ozellikler", label: "Özellikler" },
  { href: "#nasil-calisir", label: "Nasıl Çalışır" },
  { href: "#fiyatlar", label: "Fiyatlar" },
];

export const Nav = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLoginClick = () => {
    if (isAuthenticated) {
      navigate("/chat");
    } else {
      navigate("/login");
    }
  };

  const handleStartClick = () => {
    if (isAuthenticated) { navigate("/chat"); return; }
    navigate("/register");
  };

  return (
    <header data-testid="site-nav" className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${scrolled ? "bg-[#F1F1F3]/95 backdrop-blur-xl shadow-[0_1px_0_rgba(10,10,11,0.25)]" : "bg-transparent"}`}>
      <div className="mx-auto flex h-[72px] max-w-[1100px] items-center justify-between px-8 lg:px-0">
        <Logo testId="nav-logo" />
        <nav className="hidden md:flex items-center gap-10">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} data-testid={`nav-link-${l.href.slice(1)}`} className="link-underline text-[15px] font-medium text-[#0A0A0B]">{l.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3">
            <button data-testid="nav-login-btn" onClick={handleLoginClick} className="btn-ghost">
              {isAuthenticated ? "Chat'e Git" : "Giriş Yap"}
            </button>
            <button data-testid="nav-start-btn" onClick={handleStartClick} className="btn-gold">Kayıt Ol</button>
          </div>
          <button data-testid="nav-mobile-toggle" onClick={() => setOpen(!open)} className="md:hidden grid h-10 w-10 place-items-center rounded-full border border-[#0A0A0B]/20" aria-label="Menü">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <div data-testid="nav-mobile-menu" className="md:hidden mx-6 mb-4 rounded-2xl bg-[#0A0A0B] p-5 text-[#F1F1F3] shadow-2xl">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 font-display text-2xl border-b border-white/10">{l.label}</a>
          ))}
          <div className="mt-4 flex gap-3">
            <button onClick={handleLoginClick} className="btn-ghost-light flex-1">
              {isAuthenticated ? "Chat'e Git" : "Giriş Yap"}
            </button>
            <button onClick={handleStartClick} className="btn-gold flex-1 justify-center">Kayıt Ol</button>
          </div>
        </div>
      )}
    </header>
  );
};