import { useEffect, useState } from "react";
import KitCanvas from "./KitCanvas.jsx";
import Reveal from "./Reveal.jsx";
import { useLang } from "../i18n.jsx";
import { CATALOG } from "../catalog.js";
import { FONTS } from "../kit360/render.js";
import { useKit } from "../kitState.jsx";
import { wrap, section, btnAccent, SecHead, glassCard } from "../ui.jsx";

export default function Story() {
  const { t } = useLang();
  const S = t.story;
  const K = t.kit;
  const { teamId, variant, name, number, fontId, shortsNumber, customLogo } = useKit();

  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  const entry = CATALOG.find((c) => c.team.id === teamId) ?? CATALOG[0];
  const kit = entry.kits.find((k) => k.variant === variant) ?? entry.kits[0];
  const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0];
  const shownName = name.trim().replace(/\s+/g, " ") || K.defaultName;
  const shownNumber = number || "10";
  const current = S.items[active] ?? S.items[0];

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => {
      setActive((a) => (a + 1) % S.items.length);
    }, 3600);
    return () => clearInterval(id);
  }, [auto, S.items.length]);

  return (
    <section id="jarayon" aria-label={S.aria} className={`pt-[clamp(56px,8vw,108px)] ${section}`}>
      <div className={wrap}>
        <SecHead
          kicker={S.kicker}
          title={S.title}
          right={
            <button
              type="button"
              aria-pressed={auto}
              aria-label={auto ? S.pauseAria : S.playAria}
              onClick={() => setAuto((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-line bg-[#0B1230]/85 text-[12px] font-display font-semibold text-accent cursor-pointer transition-colors hover:border-accent"
            >
              <svg className="size-3.5 fill-current" viewBox="0 0 20 20" aria-hidden="true">
                {auto ? <path d="M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z" /> : <path d="M6 4.5v11l9-5.5z" />}
              </svg>
              <span>{auto ? S.pause : S.play}</span>
            </button>
          }
        >
          {S.lead}
        </SecHead>

        <Reveal className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] max-[900px]:grid-cols-1 gap-5 items-stretch">
          {/* Chap: 5 ta interaktiv bosqich kartasi */}
          <div className="flex flex-col gap-2.5" role="tablist" aria-label={S.tapeAria}>
            {S.items.map((item, i) => {
              const on = i === active;
              return (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => { setActive(i); setAuto(false); }}
                  className={`${glassCard} group text-left p-4 cursor-pointer transition-all duration-300 ${
                    on
                      ? "border-accent/70 bg-surface/95 shadow-[0_18px_40px_-20px_rgb(242_163_58/.4)]"
                      : "hover:border-accent/40 opacity-85 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className={`font-display font-bold text-[11px] tracking-[.1em] uppercase ${on ? "text-accent" : "text-muted"}`}>
                      {S.step(i + 1, S.chapters[i])}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border ${
                      on ? "border-accent/50 bg-accent/12 text-accent" : "border-line bg-bg/70 text-muted"
                    }`}>
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="m-0 mt-1.5 font-display font-bold text-[16.5px] leading-snug text-ink">{item.title}</h3>
                  <p className="m-0 mt-1 text-[14px] text-muted font-medium line-clamp-2">{item.text}</p>
                </button>
              );
            })}
          </div>

          {/* O'ng: Jonli forma sahnasi (bosqichga mos burchak va texnik ko'rsatkichlar) */}
          <div className={`${glassCard} relative overflow-hidden p-6 max-[480px]:p-4 flex flex-col items-center justify-between gap-4 bg-[radial-gradient(420px_360px_at_55%_45%,rgb(128_24_48/.24),rgb(22_34_95/.55)_52%,transparent_76%)]`}>
            <div className="w-full flex items-center justify-between gap-3">
              <span className="px-3 py-1.5 rounded-full border border-accent/40 bg-accent/12 text-[11px] font-display font-bold uppercase tracking-[.08em] text-accent">
                {S.step(active + 1, S.chapters[active])}
              </span>
              <span className="text-[12px] font-display font-semibold text-muted truncate">
                {current.badge}
              </span>
            </div>

            <div className="relative w-full max-w-[330px] my-auto">
              <KitCanvas
                team={entry.team}
                variant={kit.variant}
                frame={current.frame}
                font={font}
                scale={0.95}
                fit
                name={shownName}
                number={shownNumber}
                shortsNumber={shortsNumber ? shownNumber : ""}
                label={`${S.chapters[active]} — ${shownName} ${shownNumber}`}
                className="drop-shadow-[0_28px_34px_rgb(0_0_0/.65)] transition-all duration-300"
              />
              {customLogo && current.frame === 0 && (
                <img
                  src={customLogo.url}
                  alt={customLogo.name}
                  className="pointer-events-none absolute left-[53%] top-[24%] w-[11%] aspect-square object-contain rounded-full drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                />
              )}
            </div>

            <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
              <div className="min-w-0 flex-1">
                <b className="block font-display font-bold text-[15px] text-ink truncate">{current.title}</b>
                <span className="block text-[13px] text-muted truncate">{current.text}</span>
              </div>
              <a href="#konstruktor" className={`${btnAccent} px-4! py-3! text-[12px]! rounded-xl!`}>
                {S.cta} →
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
