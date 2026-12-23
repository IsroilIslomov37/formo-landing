import { useEffect, useRef, useState } from "react";
import KitCanvas, { kitSrc, preloadTeam } from "./KitCanvas.jsx";
import OrderDialog from "./OrderDialog.jsx";
import Reveal from "./Reveal.jsx";
import { useLang } from "../i18n.jsx";
import { FONTS, N } from "../kit360/render.js";
import { CATALOG, formatPrice } from "../catalog.js";
import { PRESETS, SIZE_GUIDE } from "../data.js";
import { useKit } from "../kitState.jsx";
import { useLiveSizes } from "../liveStock.js";
import { wrap, section, btnAccent, SecHead, glassCard } from "../ui.jsx";

const pressed = "aria-pressed:text-accent aria-pressed:border-accent aria-pressed:bg-accent/12";
const toggleBtn = `font-display font-semibold text-[12.5px] leading-none text-muted bg-transparent border border-transparent rounded-[10px] px-3.5 py-2.5 cursor-pointer transition-colors ${pressed}`;
const chip = "flex-none px-3.5 py-2 rounded-full border border-line bg-bg/75 font-kit font-bold text-sm tracking-[.06em] text-muted cursor-pointer transition duration-200 hover:text-ink hover:border-accent/60 active:scale-95";
const optBtn = `font-display font-semibold text-[12.5px] leading-none text-ink bg-bg/75 border border-line rounded-xl py-3 cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:line-through ${pressed}`;
const teamBtn = "group flex flex-col items-center gap-1.5 min-w-0 p-1.5 rounded-2xl border border-line bg-bg/75 cursor-pointer transition-colors hover:border-accent/60 aria-pressed:border-accent aria-pressed:bg-accent/12";
const arrowBtn = "grid place-items-center size-10 rounded-full border border-line bg-bg/80 text-ink cursor-pointer transition-colors hover:border-accent hover:text-accent";
const labelCls = "flex justify-between gap-3 text-sm font-bold";
const smallCls = "text-[12.5px] font-semibold text-muted";
const inputCls = "font-kit font-bold text-lg leading-none tracking-[.08em] uppercase text-ink bg-bg/80 border border-line rounded-[14px] px-4 py-[14px] w-full min-w-0 focus:outline-none focus:border-accent focus:shadow-[0_0_0_4px_rgb(242_163_58/.12)]";
const rowCls = "flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl bg-bg/75 border border-line";
const switchTrack = "absolute inset-0 rounded-full bg-[#2A3366] transition-colors duration-200 pointer-events-none after:content-[''] after:absolute after:top-1 after:left-1 after:size-[22px] after:rounded-full after:bg-ink after:transition-transform peer-checked:bg-teal peer-checked:after:translate-x-[22px] peer-focus-visible:outline-2 peer-focus-visible:outline-accent peer-focus-visible:outline-offset-[3px]";

const TAB_IDS = ["team", "text", "font", "size"];
const BACK = new Set([3, 4, 5]);
const cleanName = (v) => v
  .replace(/[`'‘’ʻʼ´]/g, "'")
  .toUpperCase()
  .replace(/[^A-ZÇŞÓǴА-ЯЁЎҚҒҲ' .-]/g, "")
  .replace(/ {2,}/g, " ")
  .replace(/^ /, "")
  .slice(0, 12);

function Switch({ checked, onChange, label }) {
  return (
    <label className="relative flex-none w-[52px] h-[30px]">
      <input className="peer absolute opacity-0 size-full m-0 cursor-pointer" type="checkbox" checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span className={switchTrack}></span>
    </label>
  );
}

function Field({ label, hint, htmlFor, children }) {
  return (
    <div className="flex flex-col gap-2">
      {htmlFor
        ? <label className={labelCls} htmlFor={htmlFor}>{label} {hint && <small className={smallCls}>{hint}</small>}</label>
        : <span className={labelCls}>{label} {hint && <small className={smallCls}>{hint}</small>}</span>}
      {children}
    </div>
  );
}

export default function Kit() {
  const { t } = useLang();
  const K = t.kit;
  const {
    teamId, selectTeam,
    variant, setVariant,
    name, setName,
    number, setNumber,
    fontId, setFontId,
    size, setSize,
    shortsNumber, setShortsNumber,
    customLogo,
    quantity, setQuantity,
  } = useKit();

  const [tab, setTab] = useState("team");
  const [frame, setFrame] = useState(4);
  const [ordering, setOrdering] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const drag = useRef(null);
  const sectionRef = useRef(null);
  const [near, setNear] = useState(false);

  const entry = CATALOG.find((c) => c.team.id === teamId) ?? CATALOG[0];
  const kit = entry.kits.find((k) => k.variant === variant) ?? entry.kits[0];
  const team = entry.team;
  const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0];
  // barcha burchaklar faqat konstruktor ekranga yaqinlashganda yuklanadi — hero avtoslayderi har soniyada jamoani
  // almashtiradi, aks holda har jamoa uchun 16 ta surat yuklanib, fon vazifalari sahifani qotirardi
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (near) return preloadTeam(team, kit.variant); }, [near, team, kit.variant]);

  const teamName = (e) => K.teams[e.team.id] ?? e.club.name;
  const shownName = name.trim().replace(/\s+/g, " ");
  const shownNumber = number;
  // o'lchamlar Formo bazasidan jonli (tugagani darhol "tugagan"), ochilmasa — build paytidagi catalog.json
  const sizes = useLiveSizes(entry.club.id, kit.id, kit.sizes);
  const soldOut = !sizes.some((s) => s.available);
  const sizeRow = sizes.find((s) => s.size === size && s.available) ?? sizes.find((s) => s.available);
  const discountPct = quantity >= 10 ? 15 : quantity >= 5 ? 10 : 0;
  const back = BACK.has(frame);
  const turn = (d) => setFrame((f) => (f + d + N) % N);

  function chooseTeam(id) {
    selectTeam(id);
  }

  function applyPreset(p, i) {
    setName(K.presets[i]);
    setNumber(p.number);
    selectTeam(p.team, "f");
    setFrame(4);
  }

  function shuffle() {
    const others = CATALOG.filter((c) => c.team.id !== teamId);
    chooseTeam(others[Math.floor(Math.random() * others.length)].team.id);
    setFontId(FONTS[Math.floor(Math.random() * FONTS.length)].id);
  }

  const onDown = (e) => {
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    if (Math.abs(dx) < 40) return;
    turn(dx < 0 ? 1 : -1);
    drag.current = e.clientX;
  };
  const onUp = () => { drag.current = null; };

  // narx serverdagi kabi: o'lcham narxi + ism/raqam bosmasi (yakuniy summani backend hisoblaydi)
  const printed = Boolean(shownName || shownNumber);
  const unitPrice = (sizeRow?.price ?? kit.price) + (printed ? kit.print ?? 0 : 0);

  function submit(e) {
    e.preventDefault();
    setOrdering(true);
  }

  return (
    <section id="konstruktor" ref={sectionRef} className={section}>
      <div className={wrap}>
        <SecHead kicker={K.kicker} title={K.title}>{K.lead}</SecHead>

        <Reveal className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 max-[900px]:grid-cols-1">
          {/* chap: haqiqiy forma, 360° aylanadi */}
          <div className={`${glassCard} self-start sticky top-[calc(var(--header-h)+16px)] max-[900px]:static flex flex-col items-center gap-3 p-6 max-[480px]:p-4 bg-[radial-gradient(380px_320px_at_50%_50%,rgb(128_24_48/.24),rgb(22_34_95/.55)_50%,transparent_75%)]`}>
            <div className="inline-flex p-1 gap-1 rounded-[14px] bg-bg/80 border border-line" role="group" aria-label={K.viewAria}>
              <button type="button" className={toggleBtn} aria-pressed={!back} onClick={() => setFrame(0)}>{K.front}</button>
              <button type="button" className={toggleBtn} aria-pressed={back} onClick={() => setFrame(4)}>{K.back}</button>
            </div>
            <div
              className="relative w-full max-w-[400px] cursor-grab active:cursor-grabbing touch-pan-y select-none"
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            >
              <KitCanvas
                team={team} variant={kit.variant} frame={frame} font={font} scale={1} fit
                name={shownName} number={shownNumber} shortsNumber={shortsNumber ? shownNumber : ""}
                label={`${K.previewAria}: ${teamName(entry)}, ${shownName} ${shownNumber}`}
                className="drop-shadow-[0_30px_30px_rgb(0_0_0/.55)]"
              />
              {customLogo && frame === 0 && (
                <img
                  src={customLogo.url}
                  alt={customLogo.name}
                  className="pointer-events-none absolute left-[53%] top-[24%] w-[11%] aspect-square object-contain rounded-full drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" className={arrowBtn} aria-label={K.prevAria} onClick={() => turn(-1)}>←</button>
              <span className="min-w-[min(13em,100%)] text-center text-[13px] font-semibold text-muted">{K.rotate} · {frame * 45}°</span>
              <button type="button" className={arrowBtn} aria-label={K.nextAria} onClick={() => turn(1)}>→</button>
            </div>
          </div>

          {/* o'ng: boshqaruv */}
          <form className={`${glassCard} flex flex-col gap-5 p-6 max-[480px]:p-4 min-w-0`} onSubmit={submit}>
            <div className="flex flex-wrap max-[480px]:flex-nowrap items-center gap-2 max-[480px]:-mx-4 max-[480px]:px-4 max-[480px]:overflow-x-auto no-scrollbar">
              {PRESETS.map((p, i) => (
                <button key={i} type="button" onClick={() => applyPreset(p, i)} className={chip}>{K.presets[i]} {p.number}</button>
              ))}
              <button type="button" onClick={shuffle} aria-label={K.shuffleAria} className={`${chip} text-accent border-accent/40`}>{K.shuffle}</button>
            </div>

            <div className="grid grid-cols-4 max-[360px]:grid-cols-2 gap-1 p-1 rounded-2xl bg-bg/80 border border-line" role="tablist" aria-label={K.tabsAria}>
              {TAB_IDS.map((id, i) => (
                <button
                  key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="kit-panel"
                  onClick={() => setTab(id)}
                  className="font-display font-semibold text-[12.5px] max-[420px]:text-[10.5px] max-[420px]:tracking-[-.01em] leading-tight text-muted py-3 rounded-xl bg-transparent border-0 cursor-pointer transition-colors aria-selected:bg-accent/12 aria-selected:text-accent wrap-fit px-1 max-[420px]:px-0.5"
                ><span className="opacity-60 max-[1100px]:hidden">{i + 1}.</span> {K.tabs[id]}</button>
              ))}
            </div>

            <div key={tab} id="kit-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-5 min-h-[250px] animate-[fadeUp_.3s_ease]">
              {tab === "team" && (
                <>
                  {/* pastki qism qo'lda tanlanadi: shortik yoki shalvar (jamoada bo'lmasa — o'chiq) */}
                  <Field label={K.variantLabel}>
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label={K.variantLabel}>
                      {["f", "l"].map((v) => {
                        const off = !entry.kits.some((x) => x.variant === v);
                        return (
                          <button key={v} type="button" className={`${optBtn} px-3 wrap-fit leading-tight!`} aria-pressed={kit.variant === v}
                            disabled={off} title={off ? K.noLong : undefined}
                            onClick={() => { setVariant(v); setFrame(0); }}>{K.variants[v]}</button>
                        );
                      })}
                    </div>
                  </Field>
                  {["national", "club"].map((kind) => {
                    const teams = CATALOG.filter((c) => c.team.kind === kind);
                    return (
                    <Field key={kind} label={K[kind]}>
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(78px,1fr))] gap-2"
                        role="group" aria-label={K[kind]}>
                        {teams.map((c) => (
                          <button key={c.team.id} type="button" className={teamBtn} aria-pressed={c.team.id === teamId} onClick={() => chooseTeam(c.team.id)}>
                            <span className="relative block w-full aspect-square overflow-hidden rounded-xl bg-[radial-gradient(75%_75%_at_50%_45%,#1B2A6E_0%,#0E1640_100%)]">
                              <img src={kitSrc(c.team.id, 0, "t")} alt="" width="600" height="800" loading="lazy" decoding="async"
                                className="absolute max-w-none w-[150%] left-[-25%] top-[-30%]" />
                            </span>
                            <span className="w-full wrap-fit text-center text-[11px] max-[480px]:text-[10.5px] font-semibold leading-tight text-muted group-aria-pressed:text-accent">{teamName(c)}</span>
                          </button>
                        ))}
                      </div>
                    </Field>
                    );
                  })}
                </>
              )}

              {tab === "text" && (
                <>
                  <Field label={K.nameLabel} hint={K.nameHint} htmlFor="kitName">
                    <input
                      className={inputCls} type="text" id="kitName" value={name} maxLength={12} autoComplete="off" spellCheck={false}
                      onFocus={() => setFrame(4)} onChange={(e) => setName(cleanName(e.target.value))}
                    />
                  </Field>
                  <Field label={K.numberLabel} hint={K.numberHint} htmlFor="kitNumber">
                    <input
                      className={inputCls} type="text" id="kitNumber" value={number} maxLength={2} inputMode="numeric" autoComplete="off"
                      onFocus={() => setFrame(4)} onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 2))}
                    />
                  </Field>
                  <div className={rowCls}>
                    <div className="min-w-0">
                      <b className="block text-[15px] wrap-fit">{K.shortsTitle}</b>
                      <small className="text-[13px] text-muted font-semibold wrap-fit block">{K.shortsSub}</small>
                    </div>
                    <Switch checked={shortsNumber} onChange={(v) => { setShortsNumber(v); setFrame(0); }} label={K.shortsTitle} />
                  </div>
                </>
              )}

              {tab === "font" && (
                <Field label={K.fontLabel} hint={K.fonts[fontId]}>
                  <div className="grid grid-cols-3 gap-2 max-[480px]:grid-cols-2" role="group" aria-label={K.fontLabel}>
                    {FONTS.map((f) => (
                      <button
                        key={f.id} type="button" className={`${optBtn} flex flex-col items-center gap-2`} aria-pressed={f.id === fontId}
                        onClick={() => { setFontId(f.id); setFrame(4); }}
                      >
                        <span className="text-[22px] leading-none" style={{ font: `${f.weight} 22px ${[f.family, f.companion, "Oswald"].filter(Boolean).join(", ")}, sans-serif` }}>AB 10</span>
                        <span className="text-xs text-muted">{K.fonts[f.id]}</span>
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {tab === "size" && (
                <div className="flex flex-col gap-4">
                  <Field
                    label={K.sizeLabel}
                    hint={
                      <button
                        type="button"
                        onClick={() => setShowGuide((g) => !g)}
                        className="bg-transparent border-0 p-0 text-accent underline underline-offset-4 cursor-pointer font-semibold text-[12.5px]"
                      >
                        {K.sizeGuideBtn}
                      </button>
                    }
                  >
                    <div className="grid grid-cols-6 gap-2 max-[480px]:grid-cols-3" role="group" aria-label={K.sizeAria}>
                      {sizes.map((s) => (
                        <button key={s.size} type="button" className={`${optBtn} text-sm flex flex-col items-center gap-1`} disabled={!s.available}
                          title={s.available ? undefined : K.sizeOut} aria-pressed={s.size === sizeRow?.size} onClick={() => setSize(s.size)}>
                          {s.size}
                          {!s.available && <span className="no-underline text-[9.5px] font-body font-bold tracking-normal text-[#FF8A8A]">{K.sizeOut}</span>}
                        </button>
                      ))}
                    </div>
                    <small className={smallCls}>{K.sizeNote}</small>
                  </Field>

                  {showGuide && (
                    <div className="rounded-2xl border border-line bg-bg/80 p-3 overflow-x-auto animate-[fadeUp_.25s_ease]">
                      <table className="w-full text-left border-collapse text-[12.5px]">
                        <thead>
                          <tr className="border-b border-line text-muted">
                            {K.sizeGuideCols.map((col) => <th key={col} className="py-1.5 px-2 font-semibold">{col}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {SIZE_GUIDE.map((r) => (
                            <tr key={r.size} className={`border-b border-line/50 last:border-0 ${r.size === sizeRow?.size ? "text-accent font-bold" : "text-ink/85"}`}>
                              <td className="py-1.5 px-2">{r.size}</td>
                              <td className="py-1.5 px-2">{r.height}</td>
                              <td className="py-1.5 px-2">{r.weight}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Jamoaviy buyurtma chegirmasi */}
                  <Field label={K.qtyLabel} hint={discountPct > 0 ? K.discountNote(discountPct) : undefined}>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { q: 1, label: K.qtySolo },
                        { q: 5, label: K.qtyTeam5 },
                        { q: 10, label: K.qtyTeam10 },
                      ].map((opt) => (
                        <button
                          key={opt.q}
                          type="button"
                          aria-pressed={quantity === opt.q}
                          onClick={() => setQuantity(opt.q)}
                          className={`${optBtn} px-2 wrap-fit leading-tight!`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>
              )}
            </div>

            {/* tanlangan forma va narx — har doim ko'rinib turadi */}
            <div className="flex flex-wrap items-center justify-between gap-3.5 pt-[18px] border-t border-line">
              <div className="min-w-0">
                <small className="block text-[13px] text-muted font-semibold wrap-fit">
                  {teamName(entry)} · {K.variants[kit.variant]} · {sizeRow?.size} · {shownName} {shownNumber}
                </small>
                <strong className="font-display font-bold text-xl leading-[1.2] tracking-[-.015em] text-accent">
                  {formatPrice(unitPrice * quantity)} {t.orderForm.sum}
                </strong>
                <small className="block text-[12px] text-muted font-semibold">
                  {discountPct > 0 ? `${K.discountNote(discountPct)} (${quantity}×)` : K.priceNote}
                </small>
              </div>
              <button type="submit" disabled={soldOut} className={`${btnAccent} max-[480px]:w-full disabled:opacity-50 disabled:cursor-not-allowed`}>
                {soldOut ? K.soldOut : K.submit}
              </button>
            </div>
          </form>
        </Reveal>
      </div>
      <OrderDialog
        open={ordering}
        onClose={() => setOrdering(false)}
        order={{
          kitId: kit.id,
          size: sizeRow?.size ?? size,
          sizes,
          onSize: setSize,
          sizePrice: (sz) => (sizes.find((s) => s.size === sz)?.price ?? kit.price) + (printed ? kit.print ?? 0 : 0),
          quantity,
          printName: shownName,
          printNumber: shownNumber,
          unitPrice,
          title: `${teamName(entry)} · ${K.variants[kit.variant]}`,
          summary: [[shownName, shownNumber].filter(Boolean).join(" "), `${quantity} ${t.orderForm.pcs}`].filter(Boolean).join(" · "),
        }}
      />
    </section>
  );
}
