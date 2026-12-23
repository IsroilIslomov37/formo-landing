import { useState } from "react";
import Reveal from "./Reveal.jsx";
import Logo from "./Logo.jsx";
import { kitSrc } from "./KitCanvas.jsx";
import { PAGES, PATHS, pagePath, useLang } from "../i18n.jsx";
import { COMPANY, FOOTER_COLS, HERO_DOTS, INSTAGRAM, PLAY, TELEGRAM } from "../data.js";
import { FONTS } from "../kit360/render.js";
import { useKit } from "../kitState.jsx";
import { wrap, section, kicker, btnAccent, btnQuiet, SecHead, glassCard } from "../ui.jsx";

const sectionPad = "pt-[clamp(56px,8vw,108px)]";

/** Interaktiv Bento Imkoniyatlar: har bir karta ichida alohida jonli mini-vidjet bor */
export function Features() {
  const { t } = useLang();
  const F = t.features;
  const K = t.kit;
  const { fontId, setFontId, selectTeam, teamId, variant, setVariant } = useKit();
  const [statusStep, setStatusStep] = useState(2);

  return (
    <section id="afzalliklar" className={`${sectionPad} ${section}`}>
      <div className={wrap}>
        <SecHead kicker={F.kicker} title={F.title}>{F.lead}</SecHead>

        <div className="grid grid-cols-12 max-[960px]:grid-cols-1 gap-4">
          {/* 1-karta (7 ustun): Dizayn studiyasi + jonli shrift tanlagich */}
          <Reveal className="col-span-7 max-[960px]:col-span-1">
            <div className={`${glassCard} h-full p-6 max-[480px]:p-5 flex flex-col justify-between gap-5 bg-[radial-gradient(360px_240px_at_90%_10%,rgb(242_163_58/.12),transparent_70%)]`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-display font-bold text-[11px] tracking-[.1em] uppercase text-accent">01</span>
                  <span className="px-2.5 py-1 rounded-full border border-line bg-bg/70 text-[11px] font-semibold text-muted">{K.fonts[fontId]}</span>
                </div>
                <h3 className="m-0 font-display font-bold text-xl text-ink">{F.items[0].title}</h3>
                <p className="m-0 mt-1.5 text-[14.5px] text-muted font-medium max-w-[38em]">{F.items[0].text}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={fontId === f.id}
                    onClick={() => setFontId(f.id)}
                    className="px-3 py-2 rounded-xl border border-line bg-bg/75 text-[12px] font-display font-semibold text-muted cursor-pointer transition-all hover:text-ink hover:border-accent/50 aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent"
                  >
                    {K.fonts[f.id]}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* 2-karta (5 ustun): Klub formalari + klik qilinadigan jamoa yelpig'ichi */}
          <Reveal delay={80} className="col-span-5 max-[960px]:col-span-1">
            <div className={`${glassCard} h-full p-6 max-[480px]:p-5 flex flex-col justify-between gap-4`}>
              <div>
                <span className="font-display font-bold text-[11px] tracking-[.1em] uppercase text-accent">02</span>
                <h3 className="m-0 mt-1 font-display font-bold text-xl text-ink">{F.items[1].title}</h3>
                <p className="m-0 mt-1.5 text-[14.5px] text-muted font-medium">{F.items[1].text}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center -space-x-3">
                  {HERO_DOTS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => selectTeam(d.id)}
                      title={K.teams[d.id] ?? d.id}
                      aria-label={K.teams[d.id] ?? d.id}
                      className={`relative size-12 rounded-2xl overflow-hidden border bg-[#122056] cursor-pointer transition-transform hover:-translate-y-1.5 hover:z-10 ${
                        teamId === d.id ? "border-accent ring-2 ring-accent/50 z-10 -translate-y-1" : "border-line"
                      }`}
                    >
                      <img
                        src={kitSrc(d.id, 0, "t")}
                        alt={K.teams[d.id] ?? d.id}
                        width="600"
                        height="800"
                        loading="lazy"
                        decoding="async"
                        className="absolute max-w-none w-[160%] left-[-30%] top-[-28%]"
                      />
                    </button>
                  ))}
                </div>
                <a href="#formalar" className="text-[12px] font-display font-bold text-accent no-underline hover:underline shrink-0">
                  18+ →
                </a>
              </div>
            </div>
          </Reveal>

          {/* 3-karta (5 ustun): Yozgi / Qishki komplekt almashtirgich */}
          <Reveal delay={120} className="col-span-5 max-[960px]:col-span-1">
            <div className={`${glassCard} h-full p-6 max-[480px]:p-5 flex flex-col justify-between gap-4`}>
              <div>
                <span className="font-display font-bold text-[11px] tracking-[.1em] uppercase text-accent">03</span>
                <h3 className="m-0 mt-1 font-display font-bold text-xl text-ink">{F.items[2].title}</h3>
                <p className="m-0 mt-1.5 text-[14.5px] text-muted font-medium">{F.items[2].text}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl border border-line bg-bg/80">
                {[
                  { id: "f", label: F.summer },
                  { id: "l", label: F.winter },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={variant === opt.id}
                    onClick={() => setVariant(opt.id)}
                    className="py-2.5 px-2 rounded-lg font-display font-semibold text-[11.5px] border border-transparent bg-transparent text-muted cursor-pointer transition-colors hover:text-ink aria-pressed:border-accent/60 aria-pressed:bg-accent/15 aria-pressed:text-accent wrap-fit leading-tight"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* 4-karta (7 ustun): Jonli buyurtma bosqichlari trekeri */}
          <Reveal delay={160} className="col-span-7 max-[960px]:col-span-1">
            <div className={`${glassCard} h-full p-6 max-[480px]:p-5 flex flex-col justify-between gap-5`}>
              <div>
                <span className="font-display font-bold text-[11px] tracking-[.1em] uppercase text-accent">04</span>
                <h3 className="m-0 mt-1 font-display font-bold text-xl text-ink">{F.items[3].title}</h3>
                <p className="m-0 mt-1.5 text-[14.5px] text-muted font-medium">{F.items[3].text}</p>
              </div>
              <div className="grid grid-cols-4 max-[480px]:grid-cols-2 gap-2">
                {F.statusSteps.map((label, idx) => {
                  const done = idx <= statusStep;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setStatusStep(idx)}
                      className={`flex items-center gap-2 max-[380px]:gap-1.5 px-3 max-[380px]:px-2 py-2.5 rounded-xl border text-[12px] font-display font-semibold cursor-pointer transition-all ${
                        done
                          ? "border-teal/60 bg-teal/12 text-ink"
                          : "border-line bg-bg/70 text-muted hover:border-accent/40"
                      }`}
                    >
                      <span className={`size-2 rounded-full shrink-0 ${done ? "bg-teal" : "bg-muted/40"}`}></span>
                      <span className="wrap-fit min-w-0 leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** 4 bosqichli ulanuvchi gorizontal timeline */
export function Steps() {
  const S = useLang().t.steps;
  const [active, setActive] = useState(0);
  const progress = ((active + 1) / S.items.length) * 100;

  return (
    <section id="qanday" className={section}>
      <div className={wrap}>
        <SecHead kicker={S.kicker} title={S.title} />

        {/* Progress chizig'i */}
        <div className="mb-4 h-1.5 w-full rounded-full bg-surface overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-gold-hi transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ol className="list-none m-0 p-0 grid grid-cols-4 gap-4 max-[1000px]:grid-cols-2 max-[560px]:grid-cols-1">
          {S.items.map((s, i) => {
            const on = active === i;
            const passed = i <= active;
            return (
              <Reveal as="li" key={i} delay={i * 80}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  aria-pressed={on}
                  className={`${glassCard} group w-full h-full text-left flex flex-col gap-2 min-w-0 p-6 cursor-pointer transition-all duration-300 ${
                    on
                      ? "-translate-y-1 border-accent/70 bg-surface/90 shadow-[0_26px_50px_-22px_rgb(242_163_58/.35)]"
                      : "hover:-translate-y-1 hover:border-accent/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`font-display font-extrabold text-[42px] leading-none transition-colors ${passed ? "text-accent" : "text-muted/60"}`}>
                      0{i + 1}
                    </span>
                    <span className={`size-3 rounded-full border transition-colors ${on ? "border-accent bg-accent" : passed ? "border-accent/60 bg-accent/30" : "border-line bg-bg"}`}></span>
                  </div>
                  <h3 className="font-display font-semibold text-[16.5px] leading-tight m-0 text-ink">{s.title}</h3>
                  <p className="m-0 text-muted text-[14.5px] font-medium">{s.text}</p>
                </button>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Interaktiv FAQ akkordeoni + Formo ilovasi CTA kartasi */
export function Cta() {
  const { t } = useLang();
  const C = t.cta;
  const faqs = t.faq.sections.slice(0, 4);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <section id="buyurtma" className={section}>
      <div className={wrap}>
        <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] max-[980px]:grid-cols-1 gap-5 items-stretch">
          {/* Chap: Tez-tez so'raladigan savollar (interaktiv akkordeon) */}
          <Reveal className={`${glassCard} p-6 max-[480px]:p-4 flex flex-col gap-3`}>
            <span className={kicker}>{t.faq.kicker}</span>
            <h2 className="m-0 font-display font-bold text-[clamp(22px,2.5vw,30px)] leading-tight text-ink">
              {t.faq.title}
            </h2>
            <div className="flex flex-col gap-2 mt-1">
              {faqs.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.title}
                    className={`rounded-2xl border transition-colors ${
                      open ? "border-accent/60 bg-surface/85" : "border-line bg-bg/65"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left bg-transparent border-0 cursor-pointer"
                    >
                      <span className="font-display font-semibold text-[14px] leading-snug text-ink">{item.title}</span>
                      <span aria-hidden="true" className={`shrink-0 text-accent font-bold transition-transform ${open ? "rotate-45" : ""}`}>+</span>
                    </button>
                    {open && (
                      <p className="m-0 px-4 pb-3.5 text-[13.5px] text-muted font-medium leading-relaxed animate-[fadeUp_.2s_ease]">
                        {item.text[0]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Reveal>

          {/* O'ng: Formo ilovasi + Telegram CTA */}
          <Reveal delay={80}>
            <div
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--mx", (e.clientX - r.left) + "px");
                e.currentTarget.style.setProperty("--my", (e.clientY - r.top) + "px");
              }}
              className="group relative h-full overflow-hidden grid grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] gap-6 items-center p-[clamp(24px,4vw,44px)] border border-line rounded-[24px] bg-[#0B1230]/90 backdrop-blur-md bg-[radial-gradient(520px_360px_at_85%_50%,rgb(128_24_48/.24),rgb(22_34_95/.5)_50%,transparent_72%)] max-[640px]:grid-cols-1"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(360px_circle_at_var(--mx,50%)_var(--my,50%),rgb(242_163_58/.14),transparent_70%)]"></div>
              <div className="relative">
                <span className={kicker}>{C.kicker}</span>
                <h2 className="font-display font-bold text-[clamp(24px,3vw,36px)] leading-[1.08] tracking-[-.025em] my-3 text-balance">{C.title}</h2>
                <p className="m-0 mb-5 max-w-[32em] text-muted font-medium text-[15px]">
                  {C.text}
                </p>
                <div className="flex flex-wrap gap-3" aria-label={C.storesAria}>
                  <a className={btnAccent} href={PLAY} target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M4 2.5v19a1 1 0 001.5.87L21 13.6a1.8 1.8 0 000-3.2L5.5 1.63A1 1 0 004 2.5z" /></svg>{C.play}</a>
                  <a className={btnQuiet} href={TELEGRAM} target="_blank" rel="noopener noreferrer">{C.telegram} →</a>
                </div>
                <span className="inline-flex items-center gap-1.5 mt-4 px-3 py-2 rounded-xl border border-line bg-bg/60 text-[11.5px] font-semibold text-muted">
                  App Store · <em className="not-italic text-teal">{C.soon}</em>
                </span>
              </div>

              <div
                aria-hidden="true"
                className="relative justify-self-center w-[min(100%,195px)] aspect-[9/18.5] transition-transform duration-500 group-hover:-rotate-3 group-hover:-translate-y-2 rounded-[32px] p-2 bg-[#05081A] border border-[rgb(150_165_255/.22)] shadow-[0_32px_70px_-24px_rgba(0,0,0,.85)] max-[640px]:w-[165px]"
              >
                <div className="h-full rounded-[24px] flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_45%,#1A2A6E_0%,#0A0F2A_62%)]">
                  <svg className="w-[46%] h-auto" viewBox="0 0 345 332">
                    <path d="M70,0 L310,0 L242,70 L70,70 L70,120 L250,120 L180,192 L70,192 L70,260 L0,332 L0,70 Z" fill="#F3F4F8" />
                    <path d="M310,0 L345,0 L277,70 L242,70 Z" fill="#D9A04A" />
                  </svg>
                  <b className="font-display font-semibold text-lg leading-none tracking-[.32em] -mr-[.32em]">FORMO</b>
                  <small className="text-[11.5px] text-[#C7CCE0] font-semibold text-center px-2">{C.phone}</small>
                  <small className="text-[12px] text-accent font-bold tabular-nums whitespace-nowrap">{COMPANY.phone}</small>
                  <i className="w-[32%] h-[3px] rounded-sm mt-[34%] bg-[linear-gradient(90deg,var(--color-accent)_60%,rgb(150_165_255/.25)_60%)]"></i>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const footLink = "inline-flex items-center gap-2.5 py-1 text-[14.5px] font-semibold text-muted no-underline transition-colors hover:text-accent aria-[current=page]:text-ink";
const footTitle = "m-0 mb-3.5 font-body font-bold text-xs leading-none tracking-[.12em] uppercase text-ink";

const FootIcon = ({ children }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="shrink-0 w-[18px] h-[18px] fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>
);

export function Footer() {
  const { t, lang, page } = useLang();
  const F = t.footer;
  const [copied, setCopied] = useState(false);

  async function share() {
    const image = document.querySelector('meta[property="og:image"]')?.content || "";
    const version = image.match(/og-([0-9a-f]+)\.png/)?.[1] || new URL(image || location.href, location.href).searchParams.get("v");
    const link = location.origin + pagePath(lang, page) + (version ? `?v=${version}` : "");
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <footer className="border-t border-line bg-bg2/65 pt-[clamp(44px,6vw,72px)] pb-[max(28px,env(safe-area-inset-bottom))]">
      <div className={wrap}>
        <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] gap-x-[clamp(24px,4vw,64px)] gap-y-10 max-[960px]:grid-cols-3 max-[560px]:grid-cols-2">
          <div className="flex flex-col items-start gap-4 max-[960px]:col-span-3 max-[560px]:col-span-2">
            <Logo label={t.logoTop} href={page ? PATHS[lang] : "#top"} />
            <p className="m-0 max-w-[26em] text-[14.5px] text-muted font-medium">{F.tagline}</p>
            <div className="flex flex-col gap-1.5 text-[14.5px] font-semibold">
              {COMPANY.phone && <a href={"tel:" + COMPANY.phone.replace(/[^\d+]/g, "")} className={footLink}><FootIcon><path d="M6 3h3l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v3a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z" /></FootIcon>{COMPANY.phone}</a>}
              <a href={TELEGRAM} target="_blank" rel="noopener noreferrer" className={footLink}><FootIcon><path d="M22 3L2 11l7 2.5M22 3l-4 18-6.5-7.5M22 3L9 13.5M9 13.5V20l3.5-4" /></FootIcon>Telegram</a>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={footLink}><FootIcon><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></FootIcon>Instagram</a>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a href={PLAY} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line text-[12.5px] font-semibold text-ink no-underline transition-colors hover:border-accent/60 hover:text-accent">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M4 2.5v19a1 1 0 001.5.87L21 13.6a1.8 1.8 0 000-3.2L5.5 1.63A1 1 0 004 2.5z" /></svg>Google Play
              </a>
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line text-[12.5px] font-semibold text-muted">
                App Store · <em className="not-italic text-teal">{t.cta.soon}</em>
              </span>
            </div>
          </div>

          {FOOTER_COLS.map(([col, pages]) => (
            <nav key={col} aria-label={F.cols[col]}>
              <h2 className={footTitle}>{F.cols[col]}</h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
                {pages.map((p) => (
                  <li key={p}>
                    <a href={pagePath(lang, p)} className={footLink} aria-current={page === p ? "page" : undefined}>{t[PAGES[p]].link}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 mt-[clamp(36px,5vw,56px)] pt-6 border-t border-line">
          <span className="text-sm font-semibold text-muted">© {new Date().getFullYear()} Formo. {F.rights}</span>
          <div className="flex items-center gap-5 ml-auto">
            <button type="button" onClick={share} aria-live="polite" className={footLink}>{copied ? F.copied : F.share}</button>
            <a href="#top" className="grid place-items-center size-10 rounded-full border border-line bg-surface text-ink no-underline transition-colors hover:border-accent hover:text-accent" aria-label={F.top}>↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
