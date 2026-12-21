import { useEffect, useRef, useState } from "react";
import Tilt from "./Tilt.jsx";
import KitCanvas, { kitReady, kitSrc, preloadTeam, warmKit } from "./KitCanvas.jsx";
import Reveal from "./Reveal.jsx";
import { useLang } from "../i18n.jsx";
import { CATALOG } from "../catalog.js";
import { HERO_DOTS } from "../data.js";
import { FONTS, N } from "../kit360/render.js";
import { useKit } from "../kitState.jsx";
import { wrap, kicker, btnAccent, glassCard } from "../ui.jsx";

const AUTOPLAY_MS = 1000;

const cleanName = (v) => v
  .replace(/[`'‘’ʻʼ´]/g, "'")
  .toUpperCase()
  .replace(/[^A-ZÇŞÓǴА-ЯЁЎҚҒҲ' .-]/g, "")
  .replace(/ {2,}/g, " ")
  .replace(/^ /, "")
  .slice(0, 12);

export default function Hero({ ready }) {
  const { t } = useLang();
  const h = t.hero;
  const K = t.kit;
  const {
    teamId, selectTeam,
    variant, setVariant,
    edition, setEdition,
    name, setName,
    number, setNumber,
    fontId, setFontId,
    shortsNumber,
    customLogo, setCustomLogo,
  } = useKit();

  const [fontOpen, setFontOpen] = useState(false);
  const [spinMode, setSpinMode] = useState(false);
  const [frame, setFrame] = useState(0);
  const [hiddenPause, setHiddenPause] = useState(false);
  const [inView, setInView] = useState(false);
  const drag = useRef(null);
  const fileRef = useRef(null);
  const fontMenuRef = useRef(null);
  const thumbSliderRef = useRef(null);
  const sliderRef = useRef(null);
  const stageRef = useRef(null);

  const entry = CATALOG.find((c) => c.team.id === teamId) ?? CATALOG[0];
  const kit = entry.kits.find((k) => k.variant === variant) ?? entry.kits[0];
  const team = entry.team;
  const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0];
  const hasLong = entry.kits.some((k) => k.variant === "l");

  const shownName = name.trim().replace(/\s+/g, " ");
  const shownNumber = number;
  const printLabel = `${shownName} ${shownNumber}`.trim();
  const teamLabel = K.teams[team.id] ?? entry.club.name;

  useEffect(() => {
    if (!fontOpen) return;
    const onDoc = (e) => {
      if (!fontMenuRef.current?.contains(e.target)) setFontOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [fontOpen]);

  useEffect(() => {
    if (spinMode) return preloadTeam(team, kit.variant);
  }, [spinMode, team, kit.variant]);

  function handleSlide(nextId) {
    selectTeam(nextId);
    // faqat slayder gorizontal suriladi — scrollIntoView butun sahifani ham surib yuborardi (avtoslayder har soniyada)
    const box = thumbSliderRef.current;
    const btn = box?.querySelector(`[data-team="${nextId}"]`);
    if (btn) {
      const b = btn.getBoundingClientRect(), c = box.getBoundingClientRect();
      box.scrollTo({ left: box.scrollLeft + b.left - c.left - (c.width - b.width) / 2, behavior: "smooth" });
    }
  }

  function stepSlider(dir) {
    const ids = CATALOG.map((c) => c.team.id);
    const idx = ids.indexOf(team.id);
    const next = ids[(idx + dir + ids.length) % ids.length];
    handleSlide(next);
  }

  useEffect(() => {
    const el = sliderRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setHiddenPause(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    onVis();
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!ready || !inView || hiddenPause || spinMode || fontOpen) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ids = CATALOG.map((c) => c.team.id);
    const idx = ids.indexOf(team.id);
    const next = CATALOG[(idx + 1 + ids.length) % ids.length];
    if (next) warmKit(next.team, variant);
    const stage = stageRef.current;
    if (stage?.animate) {
      stage.animate(
        [{ opacity: 0.65, transform: "translateX(10px) scale(.99)" }, { opacity: 1, transform: "none" }],
        { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
    // keyingi forma yuklanmagan bo'lsa kutamiz — bo'sh yoki yarim chizilgan kadr ko'rinmaydi
    const timer = window.setInterval(() => { if (!next || kitReady(next.team, variant)) stepSlider(1); }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [ready, inView, hiddenPause, spinMode, fontOpen, team.id, variant]);

  function pickEdition(ed) {
    setEdition(ed);
    if (ed === "away" && hasLong) setVariant("l");
    else setVariant("f");
  }

  function onUploadLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomLogo({ name: file.name.slice(0, 18), url: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const turn = (d) => setFrame((f) => (f + d + N) % N);
  const onDown = (e) => {
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    if (Math.abs(dx) < 36) return;
    if (!spinMode) setSpinMode(true);
    turn(dx < 0 ? 1 : -1);
    drag.current = e.clientX;
  };
  const onUp = () => { drag.current = null; };

  const editionFilter =
    edition === "away" && !hasLong
      ? "hue-rotate-[18deg] brightness-105 contrast-[1.06]"
      : edition === "third"
        ? "hue-rotate-[-28deg] saturate-[1.1] contrast-[1.08]"
        : "";

  return (
    <section className="relative overflow-x-clip pt-[clamp(22px,3.5vw,44px)] pb-[clamp(44px,6vw,84px)]">
      <div className={wrap}>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-[clamp(24px,4vw,52px)] items-center max-[980px]:grid-cols-1">
          {/* CHAP USTUN: sarlavha, afzalliklar, CTA va interaktiv FORMADAGI YOZUV vidjeti */}
          <div className="min-w-0">
            <Reveal when={ready} delay={60}>
              <span className={kicker}>{h.kicker}</span>
            </Reveal>

            <h1 className="font-display font-extrabold uppercase text-[clamp(30px,6.8vw,50px)] min-[981px]:text-[clamp(36px,3.65vw,54px)] land:text-[clamp(26px,4.2vw,34px)] leading-[1.05] tracking-[-.025em] mt-3.5 mb-4 text-balance">
              {h.lines.map((line, i) => (
                <span key={line} className="block">
                  {i === h.accent ? <span className="text-ink">{line}</span> : line}
                </span>
              ))}
            </h1>

            <Reveal when={ready} delay={140}>
              <p className="text-[15.5px] leading-relaxed font-medium text-muted max-w-[38em] m-0">
                {h.lead}
              </p>
            </Reveal>

            {/* 4 ta ixcham afzallik chipi */}
            <Reveal when={ready} delay={200} className="grid grid-cols-2 max-[480px]:grid-cols-1 gap-2 mt-5 max-w-[460px]">
              {h.pills.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-line bg-[#0B1230]/75 text-[11px] font-display font-semibold tracking-[.04em] leading-tight text-ink/90 min-w-0"
                >
                  <svg className="size-3.5 shrink-0 text-accent" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.5" />
                    <path d="M5 8.2L7.1 10.3L11.2 5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="wrap-fit min-w-0">{pill}</span>
                </span>
              ))}
            </Reveal>

            <Reveal when={ready} delay={260} className="mt-5">
              <a className={`${btnAccent} group uppercase`} href="#konstruktor">
                <span>{h.cta}</span>
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </a>
            </Reveal>

            {/* Interaktiv tezkor konstruktor: FORMADAGI YOZUV */}
            <Reveal when={ready} delay={320} className="mt-6 max-w-[500px]">
              <div className={`${glassCard} p-4 max-[480px]:p-3.5`}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-3">
                  <span className="font-display font-bold text-[11px] tracking-[.1em] uppercase text-ink/90">{h.editorTitle}</span>
                  <span className="text-[11px] font-semibold text-accent wrap-fit text-right min-w-0">{teamLabel}</span>
                </div>

                <div className="grid grid-cols-[1.45fr_1fr] gap-2.5">
                  <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-line bg-bg/75 focus-within:border-accent transition-colors min-w-0">
                    <span className="text-[11px] font-bold tracking-[.06em] uppercase text-muted shrink-0">{h.nameLabel}</span>
                    <input
                      type="text"
                      value={name}
                      maxLength={12}
                      autoComplete="off"
                      spellCheck={false}
                      aria-label={h.nameLabel}
                      onChange={(e) => setName(cleanName(e.target.value))}
                      className="w-full min-w-0 bg-transparent border-0 text-right font-display font-bold text-[14px] tracking-[.06em] uppercase text-ink focus:outline-none"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-line bg-bg/75 focus-within:border-accent transition-colors min-w-0">
                    <span className="text-[11px] font-bold tracking-[.06em] uppercase text-muted shrink-0">{h.numberLabel}</span>
                    <input
                      type="text"
                      value={number}
                      maxLength={2}
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={h.numberLabel}
                      onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 2))}
                      className="w-full min-w-0 bg-transparent border-0 text-right font-display font-bold text-[15px] text-accent focus:outline-none tabular-nums"
                    />
                  </label>
                </div>

                {/* UY | SAFAR | UCHINCHI */}
                <div className="grid grid-cols-3 gap-1 p-1 mt-2.5 rounded-xl border border-line bg-bg/80" role="group" aria-label={K.variantLabel}>
                  {h.editions.map((ed) => {
                    const active = edition === ed.id;
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => pickEdition(ed.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 max-[420px]:px-1 max-[360px]:px-0.5 rounded-lg font-display font-bold text-[11px] max-[360px]:text-[10px] tracking-[.06em] max-[420px]:tracking-[.01em] max-[420px]:gap-1 cursor-pointer transition-all truncate ${
                          active
                            ? "border border-accent/80 bg-accent/12 text-ink shadow-[0_0_16px_-4px_rgb(242_163_58/.35)]"
                            : "border border-transparent bg-transparent text-muted hover:text-ink"
                        }`}
                      >
                        {active && (
                          <span className="size-2.5 rounded-full shrink-0 border border-white/40 max-[360px]:hidden" style={{ background: team.ink }}></span>
                        )}
                        <span className="truncate">{ed.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* SHRIFT + LOGO YUKLASH */}
                <div className="grid grid-cols-2 max-[420px]:grid-cols-1 gap-2.5 mt-2.5">
                  <div className="relative" ref={fontMenuRef}>
                    <button
                      type="button"
                      aria-expanded={fontOpen}
                      onClick={() => setFontOpen((o) => !o)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-line bg-bg/75 text-[11px] font-display font-semibold uppercase tracking-[.04em] text-ink cursor-pointer hover:border-accent/60 transition-colors"
                    >
                      <span className="truncate"><span className="text-muted">{h.fontPrefix}:</span> {K.fonts[fontId]}</span>
                      <span aria-hidden="true" className={`text-muted transition-transform ${fontOpen ? "rotate-180" : ""}`}>⌄</span>
                    </button>

                    {fontOpen && (
                      <div className="absolute left-0 right-0 bottom-[calc(100%+6px)] z-30 p-1.5 rounded-xl border border-line bg-[#0B1230] shadow-[0_20px_50px_-12px_rgb(0_0_0/.9)] grid grid-cols-2 gap-1">
                        {FONTS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => { setFontId(f.id); setFontOpen(false); }}
                            aria-pressed={f.id === fontId}
                            className="flex flex-col items-start px-2.5 py-2 rounded-lg text-left border border-transparent bg-transparent text-ink cursor-pointer hover:bg-surface aria-pressed:border-accent/60 aria-pressed:bg-accent/12 aria-pressed:text-accent"
                          >
                            <span className="text-[11px] font-display font-bold truncate">{K.fonts[f.id]}</span>
                            <span className="text-[13px] opacity-80" style={{ font: `${f.weight} 13px ${[f.family, f.companion, "Oswald"].filter(Boolean).join(", ")}, sans-serif` }}>AB 10</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input ref={fileRef} type="file" accept="image/*" onChange={onUploadLogo} className="sr-only" id="heroLogoUpload" />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-line bg-bg/75 text-[11px] font-display font-semibold uppercase tracking-[.04em] text-ink cursor-pointer hover:border-accent/60 transition-colors"
                    >
                      <span className="truncate">
                        {customLogo ? customLogo.name : `+ ${h.logoUpload}`}
                      </span>
                      <span aria-hidden="true" className="text-muted">⌄</span>
                    </button>
                    {customLogo && (
                      <button
                        type="button"
                        onClick={() => setCustomLogo(null)}
                        title={h.logoClear}
                        aria-label={h.logoClear}
                        className="shrink-0 grid place-items-center size-9 rounded-xl border border-line bg-bg/75 text-muted hover:text-accent hover:border-accent/60 cursor-pointer"
                      >×</button>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* O'NG USTUN: Interaktiv FORMA SLAYDER SAHNASI (old+orqa, o'qlar, thumbnail slayder va 360°) */}
          <div ref={sliderRef} className="relative min-w-0">
            <Tilt max={8} className={`relative w-full max-w-[650px] mx-auto ${ready ? "hero-on" : ""}`}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[-6%] rounded-full bg-[radial-gradient(closest-side,rgb(160_26_54/.28),rgb(28_54_148/.22)_55%,transparent_100%)] blur-2xl"
              ></div>

              {/* Chap va o'ng slayder o'qlari */}
              <button
                type="button"
                onClick={() => stepSlider(-1)}
                aria-label={h.sliderPrev}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-[6] grid place-items-center size-10 rounded-full border border-line bg-[#0B1230]/85 backdrop-blur-md text-ink text-lg cursor-pointer shadow-lg transition-all hover:border-accent hover:text-accent hover:scale-105 max-[560px]:size-9"
              >‹</button>
              <button
                type="button"
                onClick={() => stepSlider(1)}
                aria-label={h.sliderNext}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-[6] grid place-items-center size-10 rounded-full border border-line bg-[#0B1230]/85 backdrop-blur-md text-ink text-lg cursor-pointer shadow-lg transition-all hover:border-accent hover:text-accent hover:scale-105 max-[560px]:size-9"
              >›</button>

              {/* Forma sahnasi */}
              <div
                ref={stageRef}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                className="relative aspect-[16/13.5] max-[520px]:aspect-[4/4] cursor-grab active:cursor-grabbing touch-pan-y select-none animate-[kitSlide_.32s_ease] mx-3"
              >
                {!spinMode ? (
                  <>
                    <div className="kit-fan kit-fan-r absolute right-[2%] top-[5%] w-[53%] z-[1] opacity-95 pointer-events-none">
                      <div className={`jersey-hover ${editionFilter}`}>
                        <KitCanvas
                          team={team} variant={kit.variant} frame={4} font={font} scale={0.75} fit
                          name={shownName} number={shownNumber} shortsNumber={shortsNumber ? shownNumber : ""}
                          label={`${teamLabel} — ${shownName} ${shownNumber}`}
                          className="drop-shadow-[0_26px_30px_rgb(0_0_0/.65)]"
                        />
                      </div>
                    </div>

                    <div className="kit-fan kit-fan-c relative left-[10%] top-[0%] w-[62%] z-[2]">
                      <div className={`relative jersey-hover ${editionFilter}`}>
                        <KitCanvas
                          team={team} variant={kit.variant} frame={0} font={font} scale={0.9} fit
                          name={shownName} number={shownNumber} shortsNumber={shortsNumber ? shownNumber : ""}
                          label={`${teamLabel} — ${K.front}`}
                          className="drop-shadow-[0_32px_36px_rgb(0_0_0/.72)]"
                        />
                        {customLogo && (
                          <img
                            src={customLogo.url}
                            alt={customLogo.name}
                            className="pointer-events-none absolute left-[53%] top-[24%] w-[11%] aspect-square object-contain rounded-full drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                          />
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className={`relative mx-auto w-[74%] h-full flex items-center justify-center ${editionFilter}`}>
                    <KitCanvas
                      team={team} variant={kit.variant} frame={frame} font={font} scale={1} fit
                      name={shownName} number={shownNumber} shortsNumber={shortsNumber ? shownNumber : ""}
                      label={`${teamLabel} 360° — ${frame * 45}°`}
                      className="drop-shadow-[0_32px_36px_rgb(0_0_0/.72)]"
                    />
                  </div>
                )}

                {/* Mato zoom lupasi */}
                <div
                  aria-hidden="true"
                  className="max-[560px]:hidden pointer-events-none absolute left-[18%] top-[7%] z-[4] size-[64px] rounded-full border-2 border-[rgb(180_195_255/.35)] shadow-[0_14px_30px_rgba(0,0,0,.65)] overflow-hidden bg-[#152459]"
                >
                  <svg viewBox="0 0 64 64" className="size-full opacity-85">
                    <defs>
                      <pattern id="dryfitMesh" width="6" height="6" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1.15" fill="#070E28" />
                        <circle cx="5" cy="5" r="0.9" fill="#091334" />
                      </pattern>
                    </defs>
                    <rect width="64" height="64" fill="#1F3478" />
                    <rect width="64" height="64" fill="url(#dryfitMesh)" />
                  </svg>
                </div>

                {/* Hotspot 1: MATO */}
                <div className="max-[620px]:hidden pointer-events-none absolute left-2 top-[34%] z-[4] max-w-[170px] rounded-xl border border-line bg-[#0B1230]/90 backdrop-blur-md px-3 py-2 shadow-lg">
                  <b className="block font-display font-bold text-[10px] tracking-[.1em] uppercase text-ink">{h.hotspots.fabricTitle}</b>
                  <span className="block mt-0.5 text-[11px] leading-snug text-muted line-clamp-2">{h.hotspots.fabricText}</span>
                </div>

                {/* Hotspot 2: KOMPLEKT */}
                <div className="max-[620px]:hidden pointer-events-none absolute left-3 bottom-[12%] z-[4] max-w-[160px] rounded-xl border border-line bg-[#0B1230]/90 backdrop-blur-md px-3 py-2 shadow-lg">
                  <b className="block font-display font-bold text-[10px] tracking-[.1em] uppercase text-ink">{h.hotspots.kitTitle}</b>
                  <span className="block mt-0.5 text-[11px] leading-snug text-muted truncate">
                    {kit.variant === "l" ? h.hotspots.kitLong : h.hotspots.kitShort}
                  </span>
                </div>

                {/* Hotspot 3: ISM VA RAQAM */}
                <div className="max-[620px]:hidden pointer-events-none absolute right-2 top-[3%] z-[4] max-w-[180px] rounded-xl border border-line bg-[#0B1230]/90 backdrop-blur-md px-3 py-2 shadow-lg">
                  <b className="block font-display font-bold text-[10px] tracking-[.1em] uppercase text-ink">{h.hotspots.printTitle}</b>
                  <span className="block mt-0.5 text-[11px] leading-snug text-accent font-semibold truncate">
                    {printLabel ? `“${printLabel}”` : "—"}
                  </span>
                  <span className="block text-[10.5px] leading-snug text-muted truncate">{h.hotspots.printSub}</span>
                </div>

                {/* 360° INTERAKTIV KO'RISH tugmasi */}
                <button
                  type="button"
                  onClick={() => {
                    if (!spinMode) { setSpinMode(true); setFrame(1); }
                    else turn(1);
                  }}
                  aria-label={`${h.hotspots.rotateTop} ${h.hotspots.rotateSub}`}
                  className="group absolute right-[4%] bottom-[16%] z-[5] size-[74px] max-[480px]:size-[64px] rounded-full border border-line bg-[#0B1230]/90 backdrop-blur-md flex flex-col items-center justify-center text-center cursor-pointer transition-all hover:border-accent hover:scale-105 shadow-[0_14px_30px_rgba(0,0,0,.6)]"
                >
                  <b className="font-display font-bold text-[14px] max-[480px]:text-[12.5px] leading-none text-ink group-hover:text-accent">
                    {spinMode ? `${frame * 45}°` : h.hotspots.rotateTop}
                  </b>
                  <span className="mt-1 text-[7.5px] font-display font-semibold tracking-[.06em] uppercase text-muted leading-tight px-1">
                    {h.hotspots.rotateSub}
                  </span>
                </button>

                {spinMode && (
                  <button
                    type="button"
                    onClick={() => setSpinMode(false)}
                    className="absolute left-1/2 -translate-x-1/2 bottom-2 z-[5] px-3 py-1.5 rounded-full border border-line bg-[#0B1230]/90 text-[11px] font-display font-semibold text-ink hover:border-accent cursor-pointer"
                  >
                    {h.hotspots.backHint}
                  </button>
                )}
              </div>
            </Tilt>

            {/* HERO FORMA SLAYDERI: gorizontal forma kartachalari + 5 ta rangli nuqta */}
            <div className="mt-2 flex flex-col gap-2.5">
              <div
                ref={thumbSliderRef}
                className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1 px-1"
                role="region"
                aria-label={K.national}
              >
                {CATALOG.map((c) => {
                  const active = team.id === c.team.id;
                  const lbl = K.teams[c.team.id] ?? c.club.name;
                  return (
                    <button
                      key={c.team.id}
                      data-team={c.team.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSlide(c.team.id)}
                      className={`snap-center shrink-0 inline-flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-xl border cursor-pointer transition-all ${
                        active
                          ? "border-accent bg-accent/14 text-ink shadow-[0_0_18px_-4px_rgb(242_163_58/.45)]"
                          : "border-line bg-[#0B1230]/80 text-muted hover:border-accent/50 hover:text-ink"
                      }`}
                    >
                      <span className="relative size-8 rounded-lg overflow-hidden bg-[#132056] shrink-0">
                        <img
                          src={kitSrc(c.team.id, 0, "h")}
                          alt={lbl}
                          width="1800"
                          height="2400"
                          loading="lazy"
                          decoding="async"
                          className="absolute max-w-none w-[160%] left-[-30%] top-[-28%]"
                        />
                      </span>
                      <span className="text-[11px] font-display font-semibold whitespace-nowrap">{lbl}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 px-1">
                <span className="text-[11.5px] font-display font-semibold text-muted wrap-fit min-w-0">
                  {teamLabel} · {K.inAppTitle}
                </span>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-line bg-[#0B1230]/85" role="group" aria-label={K.club}>
                  {HERO_DOTS.map((d) => {
                    const active = team.id === d.id;
                    const label = K.teams[d.id] ?? d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        title={label}
                        aria-label={label}
                        aria-pressed={active}
                        onClick={() => handleSlide(d.id)}
                        style={{ backgroundColor: d.color }}
                        className={`size-3 rounded-full cursor-pointer transition-transform border ${
                          active ? "scale-125 border-white ring-2 ring-accent/70" : "border-white/25 opacity-75 hover:opacity-100"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PASTKI 3 TA BENTO KARTOCHKA */}
        <Reveal when={ready} delay={380} className="grid grid-cols-3 max-[920px]:grid-cols-1 gap-3.5 mt-[clamp(22px,3.2vw,38px)]">
          <div className={`${glassCard} p-4 flex flex-col justify-between gap-2`}>
            {h.bentoSteps.map((st, idx) => (
              <a
                key={st.label}
                href={st.href}
                className="group flex items-center justify-between gap-2 py-1 text-[11.5px] font-display font-semibold tracking-[.04em] text-muted no-underline transition-colors hover:text-ink"
              >
                <span className="wrap-fit min-w-0">
                  <span className={idx === 0 ? "text-accent" : "text-ink/85"}>{st.label.split(".")[0]}.</span>
                  {st.label.slice(st.label.indexOf(".") + 1)}
                </span>
                <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent">→</span>
              </a>
            ))}
          </div>

          <div className={`${glassCard} p-4 flex flex-col justify-between gap-2.5`}>
            <div>
              <span className="block text-[10.5px] font-display font-semibold tracking-[.1em] uppercase text-muted">{h.bentoTeamsTop}</span>
              <b className="block mt-1 font-display font-extrabold text-[19px] leading-tight text-ink">{h.bentoTeamsCount}</b>
            </div>
            <div className="flex items-center gap-2">
              {HERO_DOTS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSlide(d.id)}
                  title={K.teams[d.id] ?? d.id}
                  aria-label={K.teams[d.id] ?? d.id}
                  className={`relative size-8 rounded-full overflow-hidden border bg-[#132056] cursor-pointer transition-transform hover:scale-110 ${
                    team.id === d.id ? "border-accent ring-1 ring-accent" : "border-line"
                  }`}
                >
                  <img
                    src={kitSrc(d.id, 0, "h")}
                    alt={K.teams[d.id] ?? d.id}
                    width="1800"
                    height="2400"
                    loading="lazy"
                    decoding="async"
                    className="absolute max-w-none w-[160%] left-[-30%] top-[-28%]"
                  />
                </button>
              ))}
            </div>
          </div>

          <a
            href="#buyurtma"
            className={`${glassCard} p-4 flex flex-col justify-between gap-1.5 no-underline transition-colors hover:border-accent/55`}
          >
            <span className="block text-[10.5px] font-display font-semibold tracking-[.1em] uppercase text-muted truncate">
              {h.bentoPriceTitle}
            </span>
            <strong className="font-display font-extrabold text-[clamp(18px,2vw,23px)] leading-tight text-accent uppercase">
              {h.bentoPriceValue}
            </strong>
            <span className="block text-[12px] font-medium text-muted wrap-fit">{h.bentoPriceNote}</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
