import { useEffect, useRef, useState } from "react";
import { FONTS, FONTS_CSS, FONT_SAMPLE, H, N, W, cutout, fontCss, layerCache, paint, prepare, ready, sharpen, garmentBox, hasBox, measureBox } from "../kit360/render.js";
import { CROP } from "../kit360/measure.js";

// Haqiqiy forma surati (Formo'dagi 360° kadrlar) + ism va raqam forma ustiga bosiladi. Fon shaffof.
// Kadrlar: /kits/<jamoa>/f0..f7.jpg (kalta yeng + shortik), l0..l7.jpg (uzun yeng + shalvar) — 0 old, 4 orqa, qadam 45°.
// f-kadrlar o'lchov uchun (600×800); chizish uchun ularning 3× nusxasi h0..h7.webp — foni olib tashlangan, alfa bilan
// (scripts/hires-kits.mjs). Uzun yengli kadrlarning asl surati yo'q — ularning nusxasi m0..m7.webp l-kadrning o'zidan
// (foni olingan, 3× kattalashtirilgan).
// t0.webp — eskizlar uchun h0 ning 600×800 nusxasi (tugma va kartochkalarda 1800px rasm yuklanmasin)
// KIT_V — rasmlar yangilanganda oshiriladi: /kits/ brauzerda 30 kun keshlanadi (vercel.json), eski nusxa qolmasin
const KIT_V = 4;
export const kitSrc = (id, i, v = "f") => `/kits/${id}/${v}${i}.${v === "f" || v === "l" ? "jpg" : "webp"}?v=${KIT_V}`;
const HI = { f: "h", l: "m" };
const RENDER_CACHE_LIMIT = 12;
const rendered = new Map();
const SHARP_BASE = 0.7;
const SHARP_MAX = 1.1;

const idle = (fn) => (typeof window !== "undefined" && window.requestIdleCallback
  ? window.requestIdleCallback(fn, { timeout: 1000 })
  : setTimeout(fn, 0));

const renderKey = ({ team, variant, frame, name, number, shortsNumber, font, w, fit }) => [
  team.id, team.ink, team.shortsInk || "", team.outline || "",
  variant, frame, name, number, shortsNumber ? "1" : "0", font.id, w, fit ? "f" : "p",
].join("|");

function cachedRender(key, canvas) {
  const snap = rendered.get(key);
  if (!snap || snap.width !== canvas.width || snap.height !== canvas.height) return false;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(snap, 0, 0);
  return true;
}

function rememberRender(key, canvas) {
  if (rendered.has(key)) return;
  if (rendered.size >= RENDER_CACHE_LIMIT) rendered.delete(rendered.keys().next().value);
  const snap = document.createElement("canvas");
  snap.width = canvas.width;
  snap.height = canvas.height;
  snap.getContext("2d").drawImage(canvas, 0, 0);
  rendered.set(key, snap);
}

const images = new Map();
function image(id, i, v, onLoad) {
  const key = `${id}/${v}${i}`;
  let im = images.get(key);
  if (!im) {
    im = new Image();
    im.decoding = "async";
    im.src = kitSrc(id, i, v);
    // oldindan (asosiy oqimdan tashqarida) ochiladi — birinchi chizishda sinxron dekodlash bo'lmaydi
    im.decode?.().catch(() => {});
    images.set(key, im);
  }
  if (!ready(im) && onLoad) im.addEventListener("load", onLoad, { once: true });
  return im;
}

// yuqori sifatli nusxa (bo'lmasa null); yuklangach qayta chiziladi
const hiImage = (id, i, v, onLoad) => (HI[v] ? image(id, i, HI[v], onLoad) : null);

// old tomon kadri (fit rejimida chegara uchun); yuklanmagan bo'lsa null
const frontOf = (id, v) => images.get(`${id}/${v}0`) ?? null;

// Jamoaning old va orqa kadrlari (yuqori sifatlisi bilan) yuklanganmi — avtoslayder tayyor bo'lmagan formaga o'tmaydi
export const kitReady = (team, v = "f") => [0, 4].every((i) => ready(image(team.id, i, v)) && (!HI[v] || image(team.id, i, HI[v]).complete));

// Og'ir chizishlar navbatda, har biri alohida kadrda bajariladi — bir nechta kanvas birga sahifani qotirmaydi.
// Har kanvas uchun faqat eng so'nggi topshiriq saqlanadi.
const jobs = new Map();
let pumping = false;
let painted = false;
const settledWaiters = [];
function schedule(canvas, job) {
  jobs.set(canvas, job);
  if (pumping) return;
  pumping = true;
  requestAnimationFrame(() => setTimeout(pump, 0));
}
function pump() {
  const next = jobs.entries().next().value;
  if (!next) {
    pumping = false;
    if (painted) settledWaiters.splice(0).forEach((f) => f());
    return;
  }
  jobs.delete(next[0]);
  next[1]();
  painted = true;
  requestAnimationFrame(() => setTimeout(pump, 0));
}

// Birinchi formalar chizib bo'lingach bajariladi (intro shundan keyin ko'tariladi)
export const kitsSettled = () => new Promise((resolve) => {
  if (painted && !pumping) resolve();
  else settledWaiters.push(resolve);
});

// fit rejimidagi oraliq kanvas (bitta, hamma uchun umumiy — chizish sinxron)
let offCanvas = null;
const offscreen = () => (offCanvas ??= document.createElement("canvas"));

// Bosma shriftlari Google Fonts'dan faqat kerak bo'lganda yuklanadi; yuklangach hamma kanvas qayta chiziladi
let fontsLink = null;
const fontListeners = new Set();
function useFonts(font, text) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const redraw = () => setTick((n) => n + 1);
    fontListeners.add(redraw);
    if (!fontsLink) {
      fontsLink = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS_CSS });
      fontsLink.onload = () => fontListeners.forEach((f) => f());
      document.head.appendChild(fontsLink);
      document.fonts?.addEventListener("loadingdone", () => {
        layerCache.clear();
        rendered.clear();
        fontListeners.forEach((f) => f());
      });
    }
    return () => fontListeners.delete(redraw);
  }, []);
  useEffect(() => {
    document.fonts?.load(fontCss(font, 48), `${text} ${FONT_SAMPLE}`).catch(() => {});
  }, [font, text]);
}

export default function KitCanvas({ team, variant = "f", frame = 0, name = "", number = "", shortsNumber, font = FONTS[0], scale = 0.75, fit = false, label, className = "" }) {
  const ref = useRef(null);
  const [tick, setTick] = useState(0);
  useFonts(font, `${name} ${number}`);

  // Bufer ekrandagi haqiqiy o'lchamga teng: brauzer tayyor kanvasni ikkinchi marta cho'zib xiralashtirmaydi
  const [cssW, setCssW] = useState(0);
  // ekrandan uzoqdagi kanvas chizilmaydi va suratlarini yuklamaydi (masalan, hero avtoslayderi jamoani almashtirganda)
  const [near, setNear] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    const ro = new ResizeObserver(([e]) => setCssW(Math.round(e.contentRect.width)));
    ro.observe(canvas);
    if (typeof IntersectionObserver === "undefined") { setNear(true); return () => ro.disconnect(); }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px 0px" });
    io.observe(canvas);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  useEffect(() => {
    if (!near) return;
    const canvas = ref.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round((cssW || W * scale) * dpr);
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = Math.round((w * H) / W);
    }
    const repaint = () => setTick((n) => n + 1);
    const img = image(team.id, frame, variant, repaint);
    const back = image(team.id, 4, variant, repaint);
    const hi = hiImage(team.id, frame, variant, repaint);
    const key = renderKey({ team, variant, frame, name, number, shortsNumber, font, w, fit });
    if (cachedRender(key, canvas)) return;
    if (!ready(img)) return;
    // fit: chegara h-kadr alfasidan olinadi — u yuklanguncha kutiladi (aks holda sekin matte hisoblanadi)
    if (fit && hi && !hi.complete) return;
    if (fit) {
      // chegaralar hali o'lchanmagan bo'lsa — fonda o'lchanadi, keyin qayta chiziladi
      const pending = [[img, hi], [back, hiImage(team.id, 4, variant)], [frontOf(team.id, variant), hiImage(team.id, 0, variant)]]
        .filter(([im, h]) => im && ready(im) && h && ready(h) && !hasBox(h));
      if (pending.length) {
        let alive = true;
        Promise.all(pending.map(([im, h]) => measureBox(im, h))).then(() => { if (alive) repaint(); });
        return () => { alive = false; };
      }
    }
    schedule(canvas, () => draw(canvas, { img, back, hi, key, team, variant, frame, name, number, shortsNumber, font, w, fit }));
  }, [team, variant, frame, name, number, shortsNumber, font, scale, fit, tick, cssW, near]);

  useEffect(() => {
    const canvas = ref.current;
    return () => jobs.delete(canvas);
  }, []);

  return (
    <canvas
      ref={ref} role="img" aria-label={label}
      className={`block w-full h-auto aspect-[3/4] ${className}`}
    />
  );
}

function draw(canvas, { img, back, hi, key, team, variant, frame, name, number, shortsNumber, font, w, fit }) {
  // yuqori sifatli kadr bo'lsa, o'tkirlashtirish shu kadrga nisbatan hisoblanadi
  const hiK = hi && ready(hi) ? hi.naturalWidth / img.naturalWidth : 1;
  const look = {
    name, number, shortsNumber, team,
    style: { font, scale: 1, nameColor: team.ink, numberColor: team.ink },
  };
  // asl suratlar o'zi yumshoq (maket) — doim SHARP_BASE o'tkirlashtiriladi, kadr cho'zilgan bo'lsa yana ko'proq
  const sharpness = (k) => Math.min(SHARP_MAX, SHARP_BASE + Math.max(0, (k / hiK - 1) * 0.6));

  if (!fit) {
    paint(canvas, img, frame, look, ready(back) ? back : null, hi);
    sharpen(canvas, sharpness(w / CROP.w));
    cutout(canvas, img, hi);
    if (ready(img) && (!hi || ready(hi) || hi.complete)) rememberRender(key, canvas);
    return;
  }

  // fit: forma (old va orqa tomonlar chegarasi birlashmasi — aylantirganda o'lchami sakramaydi) qutiga to'liq sig'adi.
  // Kadr shunday masshtabda chiziladiki, forma qismi ko'rinadigan kanvasga 1:1 ko'chadi — ortiqcha cho'zish yo'q.
  const box = [[img, hi], [back, hiImage(team.id, 4, variant)], [frontOf(team.id, variant), hiImage(team.id, 0, variant)]]
    .filter(([im, h]) => im && ready(im) && (!h || h.complete)).map(([im, h]) => garmentBox(im, h))
    .reduce((a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), r: Math.max(a.r, b.x + b.w), b: Math.max(a.b, b.y + b.h) }),
      { x: Infinity, y: Infinity, r: 0, b: 0 });
  const bw = box.r - box.x, bh = box.b - box.y;
  const k = Math.min((canvas.width * 0.94) / bw, (canvas.height * 0.96) / bh);
  const off = offscreen();
  off.width = Math.round(CROP.w * k);
  off.height = Math.round(CROP.h * k);
  paint(off, img, frame, look, ready(back) ? back : null, hi);
  const sx = (box.x - CROP.x) * k, sy = (box.y - CROP.y) * k;
  sharpen(off, sharpness(k), { x: sx - 2, y: sy - 2, w: bw * k + 4, h: bh * k + 4 });
  cutout(off, img, hi);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(off, sx, sy, bw * k, bh * k,
    (canvas.width - bw * k) / 2, (canvas.height - bh * k) / 2, bw * k, bh * k);
  if (ready(img) && (!hi || ready(hi) || hi.complete)) rememberRender(key, canvas);
}

function waitReady(im) {
  if (ready(im)) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 3000);
    im.addEventListener("load", finish, { once: true });
    im.addEventListener("error", finish, { once: true });
  });
}

export function warmKit(team, v = "f") {
  const front = image(team.id, 0, v);
  const back = image(team.id, 4, v);
  hiImage(team.id, 0, v);
  hiImage(team.id, 4, v);
  // ikki alohida bo'sh vaqtda — bitta uzun vazifa bo'lib qotirmasin
  Promise.all([waitReady(front), waitReady(back)]).then(() => {
    idle(() => { if (ready(front)) prepare(0, front, ready(back) ? back : null); });
    idle(() => { if (ready(back)) prepare(4, back, back); });
  });
}

// Jamoaning barcha burchaklari oldindan yuklanadi va yozuv joyi bo'sh vaqtda o'lchanadi — aylantirganda qotmaydi
export function preloadTeam(team, v = "f") {
  for (let i = 0; i < N; i += 1) { image(team.id, i, v); hiImage(team.id, i, v); }
  const back = image(team.id, 4, v);
  let i = 0;
  let tries = 0;
  let timer = 0;
  const step = () => {
    if (i >= N || tries > 200) return;
    const im = image(team.id, i, v);
    tries += 1;
    if (ready(im)) {
      prepare(i, im, ready(back) ? back : null);
      i += 1;
    } else if (im.complete) i += 1; // yuklanmagan kadr — o'tkazib yuboriladi
    timer = setTimeout(step, 80);
  };
  timer = setTimeout(step, 300);
  return () => clearTimeout(timer);
}
