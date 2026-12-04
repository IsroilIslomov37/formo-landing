import Reveal from "./Reveal.jsx";
import { pagePath, useLang } from "../i18n.jsx";
import { TELEGRAM } from "../data.js";
import { wrap, section, kicker, btnAccent, btnQuiet } from "../ui.jsx";

const num = (i) => String(i + 1).padStart(2, "0");

// Ajratib ko'rsatiladigan 3 asosiy va'da uchun belgilar
const ICONS = [
  <path key="0" d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zm-3 9l2 2 4-4" />,
  <path key="1" d="M4 4l16 16M9.5 5.2A7 7 0 0118.8 14.5M6.3 7.2a7 7 0 009.9 10" />,
  <path key="2" d="M5 7h14M10 11v6m4-6v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" />,
];

// /privacy/ sahifasi: chapda qisqacha, o'ngda ochiladigan bandlar. Matnlar i18n.jsx dagi `privacy` da.
export default function Privacy() {
  const { t, lang } = useLang();
  const P = t.privacy;
  return (
    <section className={`pt-[clamp(40px,6vw,88px)] ${section}`}>
      <div className={`${wrap} grid grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] gap-[clamp(28px,5vw,80px)] items-start max-[960px]:grid-cols-1`}>
        <Reveal className="@container sticky top-[calc(var(--header-h)+32px)] max-[960px]:static">
          <span className={kicker}>{P.kicker}</span>
          {/* ruscha "конфиденциальности" (~14em) ustun kengligiga qarab kichrayadi, butunligicha sig'adi */}
          <h1 className="font-display font-bold text-[clamp(26px,3vw,46px)] leading-[1.08] tracking-[-.03em] mt-4 mb-4 text-balance break-words [:lang(ru)_&]:text-[min(46px,6.8cqi)]">{P.title}</h1>
          <p className="m-0 text-muted font-medium max-w-[34em]">{P.intro}</p>
          <span className="inline-flex items-center gap-2 mt-6 px-3.5 py-2 rounded-full border border-line bg-surface/60 text-[13px] font-semibold text-muted">
            <i className="w-2 h-2 rounded-full bg-teal"></i>{P.updated}
          </span>

          <ul className="list-none p-0 m-0 mt-8 flex flex-col gap-3 max-[960px]:grid max-[960px]:grid-cols-3 max-[700px]:grid-cols-1">
            {P.highlights.map((h, i) => (
              <li key={i} className="flex items-center gap-4 p-4 rounded-2xl border border-line bg-bg2">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="shrink-0 w-11 h-11 p-2.5 rounded-xl bg-accent/12 text-accent fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]">{ICONS[i]}</svg>
                <div>
                  <b className="block font-display font-semibold text-[15px] leading-snug">{h.title}</b>
                  <span className="block mt-0.5 text-sm text-muted font-medium leading-snug">{h.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>

        <div className="flex flex-col gap-3">
          {P.sections.map((s, i) => (
            <Reveal key={i} delay={Math.min(i, 4) * 60}>
              <details open={i === 0} className="group rounded-[22px] border border-line bg-bg2 transition-colors duration-300 hover:border-accent/35 open:border-accent/35">
                <summary className="flex items-center gap-4 p-[clamp(16px,2.2vw,24px)] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span className="grid place-items-center shrink-0 w-11 h-11 rounded-xl border border-accent/30 bg-accent/10 font-display font-bold text-sm text-accent">{num(i)}</span>
                  <h3 className="flex-1 font-display font-semibold text-[clamp(16px,1.5vw,19px)] leading-tight tracking-[-.01em] m-0">{s.title}</h3>
                  <span aria-hidden="true" className="relative shrink-0 w-8 h-8 rounded-full border border-line transition-transform duration-300 group-open:rotate-45 before:absolute before:inset-0 before:m-auto before:w-3 before:h-0.5 before:bg-ink after:absolute after:inset-0 after:m-auto after:w-0.5 after:h-3 after:bg-ink"></span>
                </summary>
                <div className="px-[clamp(16px,2.2vw,24px)] pb-[clamp(18px,2.4vw,26px)] pl-[calc(clamp(16px,2.2vw,24px)+60px)] max-[560px]:pl-[clamp(16px,2.2vw,24px)]">
                  {s.text.map((p) => <p key={p} className="m-0 text-muted font-medium leading-relaxed">{p}</p>)}
                  {s.list && (
                    <ul className="list-none p-0 m-0 mt-4 grid grid-cols-2 gap-2.5 max-[700px]:grid-cols-1">
                      {s.list.map((li) => (
                        <li key={li} className="flex gap-3 px-4 py-3 rounded-xl bg-bg/60 border border-line text-[15px] font-medium leading-snug">
                          <i className="shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-accent"></i>{li}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            </Reveal>
          ))}

          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-5 mt-3 p-[clamp(20px,3vw,32px)] rounded-[22px] border border-line bg-bg2 bg-[radial-gradient(380px_220px_at_100%_100%,#16225F_0%,transparent_70%)]">
              <div className="max-w-[28em]">
                <b className="block font-display font-semibold text-lg leading-tight mb-1.5">{P.contactTitle}</b>
                <span className="block text-muted text-[15px] font-medium">{P.contactText}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <a className={btnAccent} href={TELEGRAM} target="_blank" rel="noopener noreferrer">{P.contact}</a>
                <a className={btnQuiet} href={pagePath(lang, "delete-account")}>{t.deleteAccount.link}</a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
