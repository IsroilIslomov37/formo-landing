import Reveal from "./Reveal.jsx";
import { PAGES, PATHS, pagePath, useLang } from "../i18n.jsx";
import { COMPANY, TELEGRAM } from "../data.js";
import { wrap, section, kicker, btnAccent, btnQuiet } from "../ui.jsx";

const num = (i) => String(i + 1).padStart(2, "0");

// Kartochka va ajratib ko'rsatiladigan va'dalar uchun belgilar (24×24, chiziqli)
const ICONS = {
  shield: "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zm-3 9l2 2 4-4",
  nocookie: "M4 4l16 16M9.5 5.2A7 7 0 0118.8 14.5M6.3 7.2a7 7 0 009.9 10",
  trash: "M5 7h14M10 11v6m4-6v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zm0-13v4l3 2",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  chat: "M4 5h16v11H9l-5 4V5zm4 5h8M8 13h5",
  phone: "M6 3h3l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v3a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z",
  mail: "M3 6h18v12H3zm0 0l9 7 9-7",
  pin: "M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21zm0-9a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  shirt: "M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9l-2 1-3-3 5-4z",
  ruler: "M3 16L16 3l5 5L8 21l-5-5zm4-1l2 2m1-5l2 2m1-5l2 2",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0",
  return: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z",
};

function Icon({ name, className = "" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`shrink-0 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round] ${className}`}>
      <path d={ICONS[name]} />
    </svg>
  );
}

// Sahifa ichidagi havola: PAGES kaliti (alohida sahifa) yoki "#..." (bosh sahifadagi bo'lim)
const hrefOf = (lang, to) => (to.startsWith("#") ? PATHS[lang] + to : pagePath(lang, to));

const card = "rounded-[22px] border border-line bg-bg2";
const iconBox = "w-11 h-11 p-2.5 rounded-xl bg-accent/12 text-accent";

// Aloqa kartochkalari: Telegram, telefon, e-mail, manzil, ish vaqti. Bo'sh qiymatlar ko'rsatilmaydi.
function Contacts({ C }) {
  const items = [
    { icon: "chat", label: C.telegram, value: "@" + TELEGRAM.split("/").pop(), href: TELEGRAM, ext: true },
    { icon: "phone", label: C.phone, value: COMPANY.phone, href: "tel:" + COMPANY.phone.replace(/[^\d+]/g, "") },
    { icon: "mail", label: C.email, value: COMPANY.email, href: "mailto:" + COMPANY.email.replace(/[[\]]/g, "") },
    { icon: "pin", label: C.address, value: COMPANY.address },
    { icon: "clock", label: C.hours, value: C.hoursValue },
  ].filter((it) => it.value);
  return (
    <ul className="list-none p-0 m-0 grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
      {items.map((it, i) => {
        const body = (
          <>
            <Icon name={it.icon} className={iconBox} />
            <span className="min-w-0">
              <small className="block text-[13px] font-semibold text-muted">{it.label}</small>
              <b className="block mt-0.5 font-display font-semibold text-[15.5px] leading-snug break-words">{it.value}</b>
            </span>
          </>
        );
        const cls = `flex items-center gap-4 h-full p-4 ${card}`;
        return (
          <Reveal as="li" key={it.icon} delay={i * 60}>
            {it.href
              ? <a href={it.href} className={`${cls} no-underline text-ink transition-colors hover:border-accent/50`} {...(it.ext && { target: "_blank", rel: "noopener noreferrer" })}>{body}</a>
              : <div className={cls}>{body}</div>}
          </Reveal>
        );
      })}
    </ul>
  );
}

// Kompaniya rekvizitlari (COMPANY dan)
function Requisites({ R }) {
  const rows = [[R.name, COMPANY.legalName], [R.inn, COMPANY.inn], [R.address, COMPANY.address]].filter(([, v]) => v);
  return (
    <Reveal>
      <div className={`p-[clamp(18px,2.4vw,26px)] ${card}`}>
        <b className="block font-display font-semibold text-lg leading-tight mb-4">{R.title}</b>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 max-[480px]:grid-cols-1 max-[480px]:gap-y-1">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sm font-semibold text-muted max-[480px]:mt-2">{k}</dt>
              <dd className="m-0 text-[15px] font-semibold break-words">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Reveal>
  );
}

// Yordam markazi mavzulari: har biri tegishli sahifaga olib boradi
function Topics({ topics, lang, more }) {
  return (
    <ul className="list-none p-0 m-0 grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
      {topics.map((tp, i) => (
        <Reveal as="li" key={tp.title} delay={(i % 2) * 70}>
          <a href={hrefOf(lang, tp.to)} className={`group flex flex-col gap-3 h-full p-5 no-underline text-ink transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-accent/50 ${card}`}>
            <Icon name={tp.icon} className={iconBox} />
            <b className="font-display font-semibold text-[17px] leading-tight transition-colors group-hover:text-accent">{tp.title}</b>
            <span className="text-[15px] text-muted font-medium leading-snug">{tp.text}</span>
            <span className="mt-auto pt-1 text-sm font-bold text-accent">{more} →</span>
          </a>
        </Reveal>
      ))}
    </ul>
  );
}

/**
 * Matnli sahifalar (/privacy/, /terms/, /cookies/, /about/, /contact/, /support/, /help/, /faq/):
 * chapda sarlavha va qisqacha, o'ngda kartochkalar va ochiladigan bandlar. Matnlar i18n.jsx da, PAGES kaliti bo'yicha.
 */
export default function InfoPage({ page }) {
  const { t, lang } = useLang();
  const P = t[PAGES[page]];
  const G = t.pageCommon;
  // pastki aloqa blokidagi ikkinchi tugma
  const next = P.next ?? (page === "support" ? "faq" : "support");
  return (
    <section className={`pt-[clamp(40px,6vw,88px)] ${section}`}>
      <div className={`${wrap} grid grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] gap-[clamp(28px,5vw,80px)] items-start max-[960px]:grid-cols-1`}>
        <Reveal className="@container sticky top-[calc(var(--header-h)+32px)] max-[960px]:static">
          <span className={kicker}>{P.kicker}</span>
          {/* ruscha uzun so'zlar (~14em) ustun kengligiga qarab kichrayadi, butunligicha sig'adi */}
          <h1 className="font-display font-bold text-[clamp(26px,3vw,46px)] leading-[1.08] tracking-[-.03em] mt-4 mb-4 text-balance break-words [:lang(ru)_&]:text-[min(46px,6.8cqi)]">{P.title}</h1>
          <p className="m-0 text-muted font-medium max-w-[34em]">{P.intro}</p>
          {P.updated && (
            <span className="inline-flex items-center gap-2 mt-6 px-3.5 py-2 rounded-full border border-line bg-surface/60 text-[13px] font-semibold text-muted">
              <i className="w-2 h-2 rounded-full bg-teal"></i>{P.updated}
            </span>
          )}

          {P.highlights && (
            <ul className="list-none p-0 m-0 mt-8 flex flex-col gap-3 max-[960px]:grid max-[960px]:grid-cols-3 max-[700px]:grid-cols-1">
              {P.highlights.map((h) => (
                <li key={h.title} className="flex items-center gap-4 p-4 rounded-2xl border border-line bg-bg2">
                  <Icon name={h.icon} className={iconBox} />
                  <div>
                    <b className="block font-display font-semibold text-[15px] leading-snug">{h.title}</b>
                    <span className="block mt-0.5 text-sm text-muted font-medium leading-snug">{h.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        <div className="flex flex-col gap-3">
          {page === "contact" && <Contacts C={P} />}
          {page === "contact" && <Requisites R={G.requisites} />}
          {P.topics && <Topics topics={P.topics} lang={lang} more={G.more} />}

          {P.sections?.map((s, i) => (
            <Reveal key={s.title} delay={Math.min(i, 4) * 60}>
              <details open={i === 0} className="group rounded-[22px] border border-line bg-bg2 transition-colors duration-300 hover:border-accent/35 open:border-accent/35">
                <summary className="flex items-center gap-4 p-[clamp(16px,2.2vw,24px)] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span className="grid place-items-center shrink-0 w-11 h-11 rounded-xl border border-accent/30 bg-accent/10 font-display font-bold text-sm text-accent">{num(i)}</span>
                  <h2 className="flex-1 font-display font-semibold text-[clamp(16px,1.5vw,19px)] leading-tight tracking-[-.01em] m-0">{s.title}</h2>
                  <span aria-hidden="true" className="relative shrink-0 w-8 h-8 rounded-full border border-line transition-transform duration-300 group-open:rotate-45 before:absolute before:inset-0 before:m-auto before:w-3 before:h-0.5 before:bg-ink after:absolute after:inset-0 after:m-auto after:w-0.5 after:h-3 after:bg-ink"></span>
                </summary>
                <div className="flex flex-col gap-3 px-[clamp(16px,2.2vw,24px)] pb-[clamp(18px,2.4vw,26px)] pl-[calc(clamp(16px,2.2vw,24px)+60px)] max-[560px]:pl-[clamp(16px,2.2vw,24px)]">
                  {s.text?.map((p) => <p key={p} className="m-0 text-muted font-medium leading-relaxed">{p}</p>)}
                  {s.list && (
                    <ul className="list-none p-0 m-0 mt-1 grid grid-cols-2 gap-2.5 max-[700px]:grid-cols-1">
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
                <b className="block font-display font-semibold text-lg leading-tight mb-1.5">{P.contactTitle ?? G.contactTitle}</b>
                <span className="block text-muted text-[15px] font-medium">{P.contactText ?? G.contactText}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <a className={btnAccent} href={TELEGRAM} target="_blank" rel="noopener noreferrer">{G.telegram}</a>
                <a className={btnQuiet} href={pagePath(lang, next)}>{t[PAGES[next]].link}</a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
