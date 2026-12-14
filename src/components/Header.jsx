import { useEffect, useRef, useState } from "react";
import Logo from "./Logo.jsx";
import LangSwitch from "./LangSwitch.jsx";
import { PATHS, useLang } from "../i18n.jsx";
import { NAV_HREFS } from "../data.js";
import { wrap, btnAccent } from "../ui.jsx";

const linkCls = `min-w-0 text-[12.5px] font-display font-semibold uppercase tracking-[.06em] text-muted no-underline transition-colors hover:text-ink
  min-[1101px]:whitespace-nowrap min-[1101px]:max-[1280px]:text-[11.5px] min-[1101px]:max-[1280px]:tracking-[.03em]
  max-[1100px]:whitespace-normal max-[1100px]:text-[17px] max-[1100px]:tracking-[.02em] max-[1100px]:leading-[1.2] max-[1100px]:text-ink max-[1100px]:py-[16px] max-[1100px]:px-0.5 max-[1100px]:border-b max-[1100px]:border-line max-[1100px]:hover:text-accent`;

const panelBase = `flex items-center gap-7 min-[1360px]:gap-10 transition-[opacity,transform,visibility] duration-200
  max-[1100px]:fixed max-[1100px]:inset-x-0 max-[1100px]:top-[var(--header-h)] max-[1100px]:z-[49] max-[1100px]:flex-col max-[1100px]:items-stretch max-[1100px]:gap-0
  max-[1100px]:px-[max(16px,4vw)] max-[1100px]:pt-2 max-[1100px]:pb-[22px] max-[1100px]:bg-bg/98 max-[1100px]:backdrop-blur-xl max-[1100px]:border-b max-[1100px]:border-line
  max-[1100px]:shadow-[0_30px_60px_-20px_rgba(0,0,0,.85)]`;
const panelOpen = `max-[1100px]:opacity-100 max-[1100px]:visible max-[1100px]:translate-y-0`;
const panelShut = `max-[1100px]:opacity-0 max-[1100px]:invisible max-[1100px]:-translate-y-2.5`;

export default function Header({ ready = true, minimal = false }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const burger = useRef(null);
  const panel = useRef(null);
  const bar = useRef(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    if (open) panel.current?.querySelector("a")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        burger.current?.focus({ preventScroll: true });
      }
    };
    const onClick = (e) => {
      if (!panel.current?.contains(e.target) && !burger.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1101px)");
    const onChange = (e) => { if (e.matches) setOpen(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <header className={`sticky top-0 z-50 h-[var(--header-h)] bg-bg/85 backdrop-blur-xl border-b border-line transition-transform duration-700 ease-out ${ready ? "" : "-translate-y-full"}`}>
      <div className={`${wrap} h-full flex items-center justify-between gap-4 min-[1280px]:gap-10`}>
        <Logo label={t.logoHome} href={minimal ? PATHS[lang] : undefined} />
        {minimal ? (
          <div className="flex items-center gap-3 max-[480px]:gap-2">
            <a href={PATHS[lang]} className={`${btnAccent} px-4! py-2.5! text-[12px]! rounded-xl! max-[400px]:px-3!`}>
              <span aria-hidden="true">←</span> {t.backHome}
            </a>
            <LangSwitch className="max-[480px]:hidden" />
          </div>
        ) : (
          <nav className="flex flex-1 items-center justify-end min-[1101px]:justify-between gap-4 min-[1101px]:pl-8 min-[1360px]:pl-16" aria-label={t.navAria}>
            <div
              id="navLinks" ref={panel}
              className={`${panelBase} ${open ? panelOpen : panelShut}`}
              onClick={(e) => { if (e.target.closest("a")) setOpen(false); }}
            >
              {NAV_HREFS.map((href, i) => (
                <a key={href} className={linkCls} href={href}>{t.nav[i]}</a>
              ))}
              <div className="hidden max-[480px]:block mt-[18px]">
                <a className={`${btnAccent} w-full`} href="#konstruktor">{t.order} →</a>
              </div>
              <LangSwitch className="min-[1101px]:hidden self-start mt-[18px]" />
            </div>
            <div className="flex items-center gap-3">
              <LangSwitch className="max-[1100px]:hidden" />
              <a className={`${btnAccent} px-4! py-3! text-[12px]! uppercase tracking-[.04em] rounded-xl! max-[480px]:hidden`} href="#konstruktor">
                {t.order} <span aria-hidden="true">→</span>
              </a>
              <button
                type="button" ref={burger}
                className="group hidden max-[1100px]:inline-grid place-content-center gap-[5px] size-11 flex-none rounded-xl cursor-pointer border border-line bg-surface aria-expanded:border-accent"
                aria-expanded={open} aria-controls="navLinks"
                aria-label={open ? t.menuClose : t.menuOpen}
                onClick={() => setOpen((o) => !o)}
              >
                <span className="block w-5 h-0.5 rounded-sm bg-ink transition duration-200 group-aria-expanded:translate-y-[7px] group-aria-expanded:rotate-45"></span>
                <span className="block w-5 h-0.5 rounded-sm bg-ink transition duration-200 group-aria-expanded:opacity-0"></span>
                <span className="block w-5 h-0.5 rounded-sm bg-ink transition duration-200 group-aria-expanded:-translate-y-[7px] group-aria-expanded:-rotate-45"></span>
              </button>
            </div>
          </nav>
        )}
      </div>
      <div ref={bar} aria-hidden="true" className="absolute -bottom-px left-0 h-0.5 w-full origin-left scale-x-0 bg-accent"></div>
    </header>
  );
}
