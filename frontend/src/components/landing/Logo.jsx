export const LogoMark = ({ className = "w-9 h-9" }) => (
  <img
    src="/logo.png"
    alt=""
    aria-hidden="true"
    className={`${className} object-contain`}
  />
);

export const Logo = ({ light = false, testId = "brand-logo" }) => (
  <a href="#top" data-testid={testId} className="flex items-center gap-2.5 group">
    <LogoMark className="w-14 h-12 transition-transform duration-500 group-hover:-rotate-6" />
      <span className="font-logo text-[25px] leading-none">
      <span className={light ? "text-[#F1F1F3]" : "text-[#0A0A0B]"}>Mevzu</span>
      <span className={light ? "gold-text-light" : "gold-text"}>Sağlık</span>
    </span>
  </a>
);
