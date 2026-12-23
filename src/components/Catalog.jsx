import { useEffect, useMemo, useRef, useState } from "react";
import KitCanvas, { kitSrc, preloadTeam } from "./KitCanvas.jsx";
import { TEAM_SLUGS, pagePath, useLang } from "../i18n.jsx";
import { N } from "../kit360/render.js";
import { CATALOG } from "../catalog.js";
import { useKit } from "../kitState.jsx";
import { wrap, section, btnAccent, SecHead } from "../ui.jsx";

// Konstruktor shu sahifada bo'lsa — unga suriladi, bo'lmasa (/formalar/) — jamoaning o'z sahifasiga o'tiladi
function goBuilder(teamId) {
  const el = document.getElementById("konstruktor");
  if (el) return el.scrollIntoView({ behavior: "smooth" });
  const lang = document.documentElement.lang || "uz";
  location.href = pagePath(lang, `${TEAM_SLUGS[teamId]}-formasi`) + "#konstruktor";
}

const card = "group snap-start shrink-0 w-[236px] max-[640px]:w-[200px] flex flex-col text-left rounded-[22px] border border-line bg-[#0B1230]/85 backdrop-blur-md overflow-hidden transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-accent/55 hover:shadow-[0_24px_48px_-22px_rgb(0_0_0/.9)]";
const arrowBtn = "grid place-items-center size-11 rounded-full border border-line bg-[#0B1230]/90 text-ink cursor-pointer transition-colors hover:border-accent hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed";
const pressed = "aria-pressed:text-accent aria-pressed:border-accent aria-pressed:bg-accent/12";

function Thumb({ id, alt }) {
  return (
    <span className="relative block w-full aspect-[4/5] overflow-hidden bg-[radial-gradient(75%_60%_at_50%_50%,#1B2A6E_0%,transparent_100%)]">
      <img
        src={kitSrc(id, 0, "t")}
        alt={alt}
        width="600"
        height="800"
        loading="lazy"
        decoding="async"
        className="absolute max-w-none w-[190%] left-[-45%] top-[-30%] drop-shadow-[0_14px_18px_rgb(0_0_0/.45)] transition-transform duration-500 group-hover:scale-[1.05]"
      />
    </span>
  );
}

function Viewer({ entry, onClose }) {
  const K = useLang().t.kit;
  const C = useLang().t.catalog;
  const { selectTeam } = useKit();
  const dialog = useRef(null);
  const drag = useRef(null);
  const [variant, setVariant] = useState(entry.kits[0].variant);
  const [frame, setFrame] = useState(0);
  const kit = entry.kits.find((k) => k.variant === variant) ?? entry.kits[0];
  const turn = (d) => setFrame((f) => (f + d + N) % N);
  const name = K.teams[entry.team.id] ?? entry.club.name;

  useEffect(() => {
    dialog.current.showModal();
    return () => dialog.current?.close();
  }, []);
  useEffect(() => preloadTeam(entry.team, kit.variant), [entry.team, kit.variant]);

  function customize() {
    selectTeam(entry.team.id, kit.variant);
    onClose();
    goBuilder(entry.team.id);
  }

  return (
    <dialog
      ref={dialog} aria-label={name} onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") turn(-1); if (e.key === "ArrowRight") turn(1); }}
      className="m-auto w-[min(960px,calc(100dvw-32px))] max-w-full max-h-[calc(100dvh-32px)] p-0 rounded-[28px] border border-line bg-bg text-ink overflow-y-auto backdrop:bg-black/75 backdrop:backdrop-blur-sm open:animate-[fadeUp_.3s_ease]"
    >
      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] max-[760px]:grid-cols-1">
        <div className="relative flex flex-col items-center gap-3 p-6 bg-bg2 bg-[radial-gradient(360px_320px_at_50%_50%,#16225F_0%,transparent_70%)]">
          <div
            className="w-full max-w-[440px] cursor-grab active:cursor-grabbing touch-pan-y select-none"
            onPointerDown={(e) => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (drag.current === null || Math.abs(e.clientX - drag.current) < 40) return;
              turn(e.clientX < drag.current ? 1 : -1);
              drag.current = e.clientX;
            }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
          >
            <KitCanvas team={entry.team} variant={kit.variant} frame={frame} fit label={`${name} — ${K.variants[kit.variant]}`}
              className="drop-shadow-[0_30px_30px_rgb(0_0_0/.5)]" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" className={arrowBtn} aria-label={K.prevAria} onClick={() => turn(-1)}>←</button>
            <span className="min-w-[min(11em,100%)] text-center text-[13px] font-semibold text-muted">{K.rotate} · {frame * 45}°</span>
            <button type="button" className={arrowBtn} aria-label={K.nextAria} onClick={() => turn(1)}>→</button>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-[clamp(20px,3vw,36px)]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <small className="block text-[12px] font-bold tracking-[.1em] uppercase text-accent">{K[entry.team.kind]}</small>
              <h3 className="m-0 mt-1.5 font-display font-bold text-[clamp(22px,3vw,32px)] leading-tight tracking-[-.02em] wrap-fit">{name}</h3>
            </div>
            <button type="button" onClick={onClose} aria-label={C.close}
              className="grid place-items-center shrink-0 size-11 rounded-full border border-line bg-bg2 text-ink text-xl cursor-pointer transition-colors hover:border-accent hover:text-accent">×</button>
          </div>

          {entry.kits.length > 1 && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={K.variantLabel}>
              {entry.kits.map((k) => (
                <button key={k.variant} type="button" aria-pressed={k.variant === kit.variant} onClick={() => { setVariant(k.variant); setFrame(0); }}
                  className={`font-display font-semibold text-[12.5px] leading-tight px-3 py-3 rounded-xl border border-line bg-bg2 text-ink cursor-pointer transition-colors wrap-fit ${pressed}`}>{K.variants[k.variant]}</button>
              ))}
            </div>
          )}

          <dl className="m-0 grid gap-2.5">
            <div className="flex justify-between gap-4 px-4 py-3 rounded-2xl bg-bg2 border border-line">
              <dt className="text-sm font-semibold text-muted">{C.includes}</dt>
              <dd className="m-0 text-sm font-bold text-right wrap-fit">{K.variants[kit.variant]}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3 rounded-2xl bg-bg2 border border-line">
              <dt className="text-sm font-semibold text-muted">{C.sizes}</dt>
              <dd className="m-0 text-sm font-bold text-right">{kit.sizes.filter((s) => s.available).map((s) => s.size).join(" · ") || "—"}</dd>
            </div>
          </dl>

          <div>
            <b className="block font-display font-bold text-[22px] leading-none text-accent">{K.inAppTitle}</b>
            <span className="block mt-2 text-[13px] font-semibold text-muted">{K.priceNote}</span>
          </div>

          <button type="button" className={`${btnAccent} w-full mt-auto`} onClick={customize}>{C.customize} →</button>
        </div>
      </div>
    </dialog>
  );
}

/** Interaktiv formalar slayderi: filtrlar, qidiruv, o'qlar, silliq aylantirish va 360° ko'rish */
export default function Catalog() {
  const { t } = useLang();
  const C = t.catalog;
  const K = t.kit;
  const { teamId, selectTeam } = useKit();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const trackRef = useRef(null);

  const items = useMemo(() => {
    const base = filter === "all" ? CATALOG : CATALOG.filter((c) => c.team.kind === filter);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) => (K.teams[c.team.id] ?? c.club.name).toLowerCase().includes(q));
  }, [filter, query, K.teams]);

  useEffect(() => {
    setPageIdx(0);
    if (trackRef.current) trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
  }, [filter, query]);

  function onScrollTrack() {
    const el = trackRef.current;
    if (!el) return;
    const step = 252;
    setPageIdx(Math.min(Math.max(0, items.length - 1), Math.round(el.scrollLeft / step)));
  }

  function scrollByDir(dir) {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(252, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }

  function chooseForBuilder(c) {
    selectTeam(c.team.id, c.kits[0]?.variant);
    goBuilder(c.team.id);
  }

  return (
    <section id="formalar" className={`pt-[clamp(56px,8vw,112px)] ${section}`}>
      <div className={wrap}>
        <SecHead
          kicker={C.kicker}
          title={C.title}
          right={
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Qidiruv */}
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={C.searchPlaceholder}
                aria-label={C.searchPlaceholder}
                className="w-[175px] max-[480px]:w-full px-3.5 py-2.5 rounded-xl border border-line bg-[#0B1230]/85 text-[12.5px] font-semibold text-ink placeholder:text-muted focus:outline-none focus:border-accent"
              />
              {/* Filtr tugmalari */}
              <div className="inline-flex p-1 gap-1 rounded-xl border border-line bg-[#0B1230]/85" role="group" aria-label={C.kicker}>
                {["all", "national", "club"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-2 rounded-lg font-display font-semibold text-[11.5px] border border-transparent bg-transparent text-muted cursor-pointer transition-colors hover:text-ink ${pressed}`}
                  >
                    {C.filters[f]}
                  </button>
                ))}
              </div>
              {/* Slayder o'qlari */}
              <div className="inline-flex items-center gap-2">
                <button type="button" className={arrowBtn} aria-label={C.prev} onClick={() => scrollByDir(-1)}>←</button>
                <span className="min-w-[4.5ch] text-center text-[12px] font-display font-bold text-muted tabular-nums">
                  {items.length ? `${String(pageIdx + 1).padStart(2, "0")}/${String(items.length).padStart(2, "0")}` : "00/00"}
                </span>
                <button type="button" className={arrowBtn} aria-label={C.next} onClick={() => scrollByDir(1)}>→</button>
              </div>
            </div>
          }
        >
          {C.lead}
        </SecHead>

        {/* Gorizontal formalar slayderi */}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-line bg-[#0B1230]/80 p-8 text-center text-muted font-semibold">
            {C.empty}
          </div>
        ) : (
          <>
            <div
              ref={trackRef}
              onScroll={onScrollTrack}
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-3 -mx-1 px-1"
            >
              {items.map((c) => {
                const teamName = K.teams[c.team.id] ?? c.club.name;
                const selected = teamId === c.team.id;
                return (
                  <article
                    key={c.team.id}
                    className={`${card} ${selected ? "border-accent/70 ring-1 ring-accent/40" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpen(c)}
                      aria-haspopup="dialog"
                      aria-label={`${teamName} — ${C.open}`}
                      className="w-full p-0 border-0 bg-transparent text-left cursor-zoom-in"
                    >
                      <Thumb id={c.team.id} alt={`${teamName} — ${K[c.team.kind]}`} />
                    </button>
                    <div className="flex flex-col gap-2 p-3.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-display font-bold uppercase tracking-[.08em] text-accent wrap-fit min-w-0">
                          {K[c.team.kind]}
                        </span>
                        <span className="text-[10.5px] font-semibold text-muted shrink-0">
                          {c.kits.length > 1 ? "2x" : "1x"}
                        </span>
                      </div>
                      <h3 className="m-0 font-display font-bold text-[15px] leading-tight wrap-fit text-ink">
                        {teamName}
                      </h3>
                      <span className="text-[12.5px] font-semibold text-muted wrap-fit">
                        {C.inApp}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 mt-auto pt-2">
                        <button
                          type="button"
                          onClick={() => setOpen(c)}
                          className="px-2.5 max-[700px]:px-1 py-2 rounded-xl border border-line bg-bg/70 text-[11.5px] max-[700px]:text-[10.5px] font-display font-semibold text-ink cursor-pointer transition-colors hover:border-accent hover:text-accent wrap-fit leading-tight"
                        >
                          {C.open}
                        </button>
                        <button
                          type="button"
                          onClick={() => chooseForBuilder(c)}
                          className="px-2.5 max-[700px]:px-1 py-2 rounded-xl border border-accent/40 bg-accent/12 text-[11.5px] max-[700px]:text-[10.5px] font-display font-bold text-accent cursor-pointer transition-colors hover:bg-accent hover:text-[#070B1E] wrap-fit leading-tight"
                        >
                          {C.select}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-3 h-1 w-full rounded-full bg-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-gold-hi transition-all duration-300"
                style={{ width: `${Math.max(10, ((pageIdx + 1) / Math.max(1, items.length)) * 100)}%` }}
              />
            </div>
          </>
        )}
      </div>

      {open && <Viewer key={open.team.id} entry={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
