/* Forma 360° chizish yadrosi — Formo monoreposidan nusxa (frontend/src/pages/Superadmin/Kit360/render.js).
   Admin sahifasi, mobil viewer va landing konstruktori shuni ishlatadi: kadr + ism/raqam tana sirtiga egilib, mato soyasi bilan bosiladi. DOM'dan faqat canvas kerak (React yo'q). */
import { closeGaps, edgeColors, matte } from './matte';
import { CROP, isPants, garmentMask, healedPixels, printLayout, projectedHalf } from './measure';

// Ekrandagi mantiqiy o'lcham (3:4); bufer — W×dpr, kadrdan CROP qismi cho'ziladi
export const W = 600;
export const H = 800;
export const N = 8;

// Har klub/terma jamoaga bitta forma. kind — tanlash tugmalari guruhi; ink — yozuv rangi, shortsInk — shortikdagi
// (shortik rangi boshqa bo'lsa), outline — klub uslubidagi kontur
export const TEAMS = [
  { id: 'es', kind: 'national', name: 'Ispaniya', ink: '#f6c23e' },
  { id: 'ar', kind: 'national', name: 'Argentina', ink: '#111318', shortsInk: '#ffffff' },
  { id: 'fr', kind: 'national', name: 'Fransiya', ink: '#ffffff', shortsInk: '#1f2a5c' },
  { id: 'en', kind: 'national', name: 'Angliya', ink: '#1b2450', shortsInk: '#ffffff' },
  { id: 'pt', kind: 'national', name: 'Portugaliya', ink: '#f3c74a' },
  { id: 'uz', kind: 'national', name: "O'zbekiston", ink: '#ffffff', shortsInk: '#1e3a8a' },
  { id: 'de', kind: 'national', name: 'Germaniya', ink: '#111318', shortsInk: '#ffffff' },
  { id: 'rm', kind: 'club', name: 'Real Madrid', ink: '#1b2450', outline: '#c9a13b' },
  { id: 'fcb', kind: 'club', name: 'Barselona', ink: '#f2c12e' },
  { id: 'mu', kind: 'club', name: 'Manchester Yunayted', ink: '#ffffff', shortsInk: '#111318' },
  { id: 'psg', kind: 'club', name: 'PSJ', ink: '#ffffff', outline: '#d6202f' },
  { id: 'mci', kind: 'club', name: 'Manchester Siti', ink: '#1b2450' },
  { id: 'lfc', kind: 'club', name: 'Liverpul', ink: '#ffffff' },
  { id: 'ars', kind: 'club', name: 'Arsenal', ink: '#ffffff', shortsInk: '#db0007', outline: '#1b2450' },
  { id: 'che', kind: 'club', name: 'Chelsi', ink: '#ffffff', outline: '#034694' },
  { id: 'juv', kind: 'club', name: 'Yuventus', ink: '#ffffff', shortsInk: '#111318', outline: '#111318' },
  { id: 'rom', kind: 'club', name: 'Roma', ink: '#f7b731', outline: '#8e1f2f' },
  { id: 'atm', kind: 'club', name: 'Atletiko Madrid', ink: '#ffffff', outline: '#cb3524' },
];

/* Bosma shriftlari — har biri lotin, kirill va o'zbek kirill (Ў Қ Ғ Ҳ) harflariga ega (Google Fonts: cyrillic-ext).
   Kollej shriftida cyrillic-ext yo'q — Қ Ғ Ҳ uning o'z oilasidagi Alumni Sans dan olinadi; oxirgi zaxira — Oswald, Arial emas.
   weight — shriftning yuklangan haqiqiy qalinligi (soxta bold bo'lmasin). */
export const FONTS = [
  { id: 'sport', label: 'Sport', family: '"Sofia Sans Extra Condensed"', weight: 800 },
  { id: 'classic', label: 'Klassik', family: 'Oswald', weight: 700 },
  { id: 'athletic', label: 'Atletik', family: '"Alumni Sans"', weight: 800 },
  { id: 'modern', label: 'Modern', family: 'Tektur', weight: 700 },
  { id: 'college', label: 'Kollej', family: '"Alumni Sans Collegiate One"', weight: 400, companion: '"Alumni Sans"' },
  { id: 'wide', label: 'Keng', family: 'Unbounded', weight: 700 },
];
export const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Sofia+Sans+Extra+Condensed:wght@800&family=Oswald:wght@700'
  + '&family=Alumni+Sans:wght@800&family=Tektur:wght@700&family=Alumni+Sans+Collegiate+One&family=Unbounded:wght@700&display=swap';
export const FONT_SAMPLE = 'ISM ИСМ ЎҚҒҲ 10';
export const fontCss = (f, size) => `${f.weight} ${size}px ${[f.family, f.companion, 'Oswald'].filter(Boolean).join(', ')}, sans-serif`;

/* Tana sirti (ellips) bo'ylab yoy uzunligi: t — sirtdagi burchak (0 — orqa/old markazi), s(t) — markazdan px.
   Matn qatlami ustunlari s bo'yicha joylashadi: o'rtada to'g'ri, chetlarga va burilishga qarab siqiladi. */
const arcs = new WeakMap();
function arcOf(surface) {
  if (!arcs.has(surface)) {
    const n = 512;
    const ss = new Float64Array(n + 1);
    for (let i = 1; i <= n; i += 1) {
      const t = -Math.PI + (2 * Math.PI * (i - 0.5)) / n;
      ss[i] = ss[i - 1] + Math.hypot(surface.a * Math.cos(t), surface.b * Math.sin(t)) * ((2 * Math.PI) / n);
    }
    const mid = ss[n / 2];
    for (let i = 0; i <= n; i += 1) ss[i] -= mid;
    arcs.set(surface, ss);
  }
  return arcs.get(surface);
}
function arcAt(ss, t) {
  const n = ss.length - 1;
  const f = ((t + Math.PI) / (2 * Math.PI)) * n;
  const i = Math.max(0, Math.min(n - 1, Math.floor(f)));
  return ss[i] + (ss[i + 1] - ss[i]) * (f - i);
}
const facesCamera = ({ a, b, theta }, t) => b * Math.cos(t) * Math.cos(theta) - a * Math.sin(t) * Math.sin(theta) > 0;

/* Matn qatlami — qurilma pikselida (K = bufer px / kadr px), tanlangan shrift, harflar orasi, ixtiyoriy kontur.
   Balandlik — bosh harflar balandligi (z.size, 'H0' bo'yicha), qatlam o'lchami esa shu matnning haqiqiy chegaralaridan:
   Й Ё Ў ustidagi belgilar, Д Ц Щ Қ Ҳ pastki chiqiqlari va kontur kesilmaydi. */
// Matn maxW dan keng bo'lsa shrift kichraytiriladi (masalan, keng shriftda "88" 120% da tana chetiga chiqmasin)
export const fitFont = (px, inkW, maxW) => (maxW > 0 && inkW > maxW ? (px * maxW) / inkW : px);

export const layerCache = new Map();
function textLayer(text, z, font, color, outline, K) {
  const key = [text, font.id, z.size, Math.round(z.maxW || 0), z.track, color, outline, K.toFixed(3)].join('|');
  if (layerCache.has(key)) return layerCache.get(key);
  const c = document.createElement('canvas');
  const x = c.getContext('2d', { willReadFrequently: true });
  const setFont = (px) => {
    x.font = fontCss(font, px);
    if ('letterSpacing' in x) x.letterSpacing = `${z.track * K}px`;
  };
  setFont(100);
  const capRatio = x.measureText('H0').actualBoundingBoxAscent / 100 || 0.72;
  let px = (z.size * K) / capRatio;
  setFont(px);
  let m = x.measureText(text);
  const inkWidth = (mm) => (mm.actualBoundingBoxLeft || 0) + (mm.actualBoundingBoxRight || mm.width);
  const fitted = fitFont(px, inkWidth(m), (z.maxW || 0) * K);
  if (fitted !== px) {
    px = fitted;
    setFont(px);
    m = x.measureText(text);
  }
  const stroke = outline ? Math.max(K, px * capRatio * 0.045) : 0;
  const pad = Math.ceil(stroke) + 2;
  const ascent = Math.ceil(m.actualBoundingBoxAscent);
  const descent = Math.ceil(m.actualBoundingBoxDescent);
  const left = m.actualBoundingBoxLeft || 0;
  c.width = Math.max(1, Math.ceil(inkWidth(m)) + pad * 2);
  c.height = Math.max(1, ascent + descent + pad * 2);
  setFont(px); // o'lcham o'zgarganda kontekst holati tozalanadi
  x.lineJoin = 'round';
  const baseline = pad + ascent;
  if (outline) {
    x.strokeStyle = outline;
    x.lineWidth = stroke * 2;
    x.strokeText(text, pad + left, baseline);
  }
  x.fillStyle = color;
  x.fillText(text, pad + left, baseline);
  const layer = { data: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, baseline };
  if (layerCache.size > 24) layerCache.delete(layerCache.keys().next().value);
  layerCache.set(key, layer);
  return layer;
}

// Suratning piksellari va kiyim maskasi — kadr bo'yicha, joylashuv — kadr va masshtab bo'yicha keshlanadi
const pixelCache = new WeakMap();
function pixels(img) {
  if (!pixelCache.has(img)) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const data = x.getImageData(0, 0, c.width, c.height);
    pixelCache.set(img, { data, mask: garmentMask(data) });
  }
  return pixelCache.get(img);
}
// 45° kadrda ko'zgudek chizilgan gerb mato bilan yamalgan nusxa: { data, canvas } yoki null — kadr va 180° kadr
// tayyorligi bo'yicha keshlanadi. Raqam yozilmagan bo'lsa ham shu kadr chiziladi — birinchi raqamda gerb miltillamaydi.
const healed = new WeakMap();
function healedFor(frame, img, backImg) {
  if (frame !== 1) return null;
  const key = backImg ? 1 : 0;
  if (!healed.has(img) || healed.get(img).key !== key) {
    const data = healedPixels(frame, pixels(img).data, backImg && pixels(backImg).data);
    let canvas = null;
    if (data) {
      canvas = Object.assign(document.createElement('canvas'), { width: data.width, height: data.height });
      canvas.getContext('2d').putImageData(new ImageData(data.data, data.width, data.height), 0, 0);
    }
    healed.set(img, { key, value: data && { data, canvas } });
  }
  return healed.get(img).value;
}

const prints = new WeakMap();
function printFor(frame, img, backImg, scale) {
  if (!prints.has(img)) prints.set(img, new Map());
  const byKey = prints.get(img);
  // 180° kadr yuklanmagan bo'lsa ham keshlanadi, lekin alohida kalit bilan — yuklangach qayta o'lchanadi.
  // Yamalgan kadrda o'lchanadi: o'chirilgan gerbni logoTop logotip deb ko'rmaydi
  const key = `${backImg ? 1 : 0}|${scale}`;
  const source = healedFor(frame, img, backImg)?.data ?? pixels(img).data;
  if (!byKey.has(key)) byKey.set(key, printLayout(frame, source, backImg && pixels(backImg).data, scale));
  return { zones: byKey.get(key), mask: pixels(img).mask };
}

/** Kadr pikseli, kiyim maskasi va yozuv joylashuvini oldindan hisoblab keshlaydi (aylantirishda qotmasin) */
export function prepare(frame, img, backImg, scale = 1) {
  if (ready(img)) printFor(frame, img, ready(backImg) ? backImg : null, scale);
}

/* Matnni tana sirtiga "kiyintirish" — teskari tanlov: buferning har ustuni uchun sirtdagi burchak t va yoy s topiladi,
   matn qatlamidan shu joy bilinear olinadi. Ustunlar bir-birini qoplamaydi — burilishlarda qorong'i chiziqlar bo'lmaydi.
   Kiyim maskasi (mato bo'lmagan joy — qo'l, fon) shaffoflikka ko'paytiriladi. */
// flat — yozuv tana/oyoq silindriga o'ralmaydi: markazidagi urinma tekislikka bosilgandek, faqat burchakka qarab
// eniga bir tekis qisqaradi (harflar qiyshaymaydi, chetda "ichkariga" kirib ketmaydi)
function warp(layer, z, mask, imgW, K, bw, bh, flat = false, centerPx = null) {
  const S = z.surface;
  const R = projectedHalf(S);
  const phi = Math.atan2(S.b * Math.sin(S.theta), S.a * Math.cos(S.theta));
  const ss = arcOf(S);
  const s0 = arcAt(ss, S.t0 || 0);
  const top = (z.y - CROP.y) * K - layer.baseline;
  const y0 = Math.max(0, Math.floor(top));
  const y1 = Math.min(bh, Math.ceil(top + layer.h));
  const cols = [];
  if (flat) {
    const t0 = S.t0 || 0;
    const xc = S.mid + R * Math.sin(t0 + phi);
    // kadrdagi x ning yoy uzunligiga nisbati (1 — to'g'ri qarshida, yon burchakda kichrayadi)
    let fore = Math.max(0.3, Math.min(1, (R * Math.cos(t0 + phi)) / Math.hypot(S.a * Math.cos(t0), S.b * Math.sin(t0))));
    // yozuv tananing ko'rinib turgan enidan chiqmasin (yon burchakda ism yelka chetida qirqilmasin): avval ichkariga suriladi,
    // sig'masa — eniga toraytiriladi
    let left = S.mid - R * 0.86;
    let right = S.mid + R * 0.86;
    if (mask) {
      // kiyimning shu balandlikdagi haqiqiy eni (yozuvning yuqori, o'rta va pastki qatori, eng tori olinadi)
      const topY = z.y - layer.baseline / K;
      for (const yy of [topY + 2, (topY + z.y) / 2, z.y - 1].map(Math.round)) {
        let l = Math.round(xc);
        let r = l;
        if (yy < 0 || (mask[yy * imgW + l] || 0) < 128) continue;
        while (l > 0 && (mask[yy * imgW + l - 1] || 0) >= 128) l -= 1;
        while (r < imgW - 1 && (mask[yy * imgW + r + 1] || 0) >= 128) r += 1;
        const pad = (r - l) * 0.08 + 2;
        left = Math.max(left, l + pad);
        right = Math.min(right, r - pad);
      }
    }
    const room = Math.max(4, right - left);
    if ((layer.w / 2) * fore > (room / 2) * K) fore = ((room / 2) * K) / (layer.w / 2);
    const half = (layer.w / 2) * fore;
    const xcPx = Math.max((left - CROP.x) * K + half, Math.min((right - CROP.x) * K - half, centerPx ?? (xc - CROP.x) * K));
    const xcs = CROP.x + xcPx / K;
    const X0 = Math.floor(xcPx - half);
    for (let X = Math.max(0, X0); X < Math.min(bw, X0 + 2 * half + 2); X += 1) {
      const xs = CROP.x + (X + 0.5) / K;
      const lc = ((xs - xcs) * K) / fore + layer.w / 2 - 0.5;
      if (lc > -1 && lc < layer.w) cols.push([X, lc, xs]);
    }
  }
  for (let X = Math.max(0, Math.floor((S.mid - R - CROP.x) * K)); !flat && X < Math.min(bw, Math.ceil((S.mid + R - CROP.x) * K)); X += 1) {
    const xs = CROP.x + (X + 0.5) / K;
    const u = (xs - S.mid) / R;
    if (Math.abs(u) >= 1) continue;
    const t = Math.asin(u) - phi;
    if (!facesCamera(S, t)) continue;
    const lc = (arcAt(ss, t) - s0) * K + layer.w / 2 - 0.5;
    if (lc > -1 && lc < layer.w) cols.push([X, lc, xs]);
  }
  if (!cols.length || y1 <= y0) return null;
  const x0 = cols[0][0];
  const w = cols[cols.length - 1][0] - x0 + 1;
  const h = y1 - y0;
  // premultiplied RGBA — bilinear chetlarda qora hoshiya bermasin
  const ink = new Float32Array(w * h * 4);
  const L = layer.data;
  const tap = (xx, yy) => (xx < 0 || yy < 0 || xx >= layer.w || yy >= layer.h ? -1 : (yy * layer.w + xx) * 4);
  for (const [X, lc, xs] of cols) {
    const cx0 = Math.floor(lc);
    const ax = lc - cx0;
    const mx = xs - 0.5;
    const mx0 = Math.floor(mx);
    const mfx = mx - mx0;
    for (let Y = y0; Y < y1; Y += 1) {
      const ly = Y - top;
      const cy0 = Math.floor(ly);
      const ay = ly - cy0;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const [dx, dy, wt] of [[0, 0, (1 - ax) * (1 - ay)], [1, 0, ax * (1 - ay)], [0, 1, (1 - ax) * ay], [1, 1, ax * ay]]) {
        const i = tap(cx0 + dx, cy0 + dy);
        if (i < 0 || !wt) continue;
        const pa = (L[i + 3] / 255) * wt;
        r += L[i] * pa;
        g += L[i + 1] * pa;
        b += L[i + 2] * pa;
        a += pa;
      }
      if (a < 0.002) continue;
      if (mask) {
        const my = CROP.y + (Y + 0.5) / K - 0.5;
        const my0 = Math.floor(my);
        const mfy = my - my0;
        const mAt = (xx, yy) => mask[yy * imgW + xx] || 0;
        const m = ((mAt(mx0, my0) * (1 - mfx) + mAt(mx0 + 1, my0) * mfx) * (1 - mfy)
          + (mAt(mx0, my0 + 1) * (1 - mfx) + mAt(mx0 + 1, my0 + 1) * mfx) * mfy) / 255;
        r *= m;
        g *= m;
        b *= m;
        a *= m;
      }
      const o = ((Y - y0) * w + (X - x0)) * 4;
      ink[o] = r;
      ink[o + 1] = g;
      ink[o + 2] = b;
      ink[o + 3] = a;
    }
  }
  return { x: x0, y: y0, w, h, ink };
}

/* Matoga "yopishtirish" (qurilma pikselida, radiuslar K ga ko'paytiriladi):
   - burma: harflar mato relyefi bo'ylab siljiydi (Photoshop'dagi Displace kabi) — yorqinlik gradientiga qarab, MAX_SHIFT px gacha;
   - soya: yorqinlik atrofdagi (SHADE_R) o'rtachaga nisbatan — mato rangi emas, faqat soya va burmalar ta'sir qiladi;
   - yo'l-yo'l formalar (ar, fcb, psg): rang chegarasi (r−g, g−b xromatikasi atrofda keskin o'zgaradi) burma emas —
     u yerda siljish, soya va yaltirash so'ndiriladi, aks holda harflar chiziq chetida yirtiladi va oqarib ketadi;
   - plyonka: burmalarning yorug' joyida yumshoq yaltirash (≤ SHEEN_MAX, qora bosmani kulrang qilmaydi) va mayda don. */
const SHADE_R = 9;
const BEND_R = 4;
const MAX_SHIFT = 3;
const SHEEN_MAX = 18;
// Shortik/shalvar raqamida siljish chegarasi harf balandligiga nisbatan: kichik (~18 px) raqamda 3 px siljish harfning ~17% i —
// qora shalvarda (ar, de) "1" qiyshayib, yirtilib qolardi. Orqadagi ism/raqamda — avvalgidek MAX_SHIFT.
const SHIFT_PER_SIZE = 0.05;
function shadeInto(ctx, zone, K, size = Infinity, flat = false) {
  // tekis raqam (shortik/shalvar) burma bo'ylab siljimaydi — faqat soya oladi
  const maxShift = flat ? 0 : Math.min(MAX_SHIFT, size * SHIFT_PER_SIZE);
  // Kichik raqam qora matodagi chuqur burma soyasida kulrang bo'lib, harfi yo'qolib qolmasin
  const minShade = Number.isFinite(size) ? 0.9 : 0.7;
  const pad = Math.ceil(MAX_SHIFT * K) + 1;
  const Rs = Math.max(1, Math.round(SHADE_R * K));
  const Rb = Math.max(1, Math.round(BEND_R * K));
  const margin = pad + Rs + 1;
  const bx = Math.max(0, zone.x - margin);
  const by = Math.max(0, zone.y - margin);
  const bw = Math.min(ctx.canvas.width, zone.x + zone.w + margin) - bx;
  const bh = Math.min(ctx.canvas.height, zone.y + zone.h + margin) - by;
  if (bw <= 2 || bh <= 2) return;
  const base = ctx.getImageData(bx, by, bw, bh);
  const B = base.data;
  // integral tasvirlar — yorqinlik va xromatika (o'rtacha va dispersiya) har nuqta atrofida tez hisoblanadi
  const stride = bw + 1;
  const IL = new Float64Array(stride * (bh + 1));
  const IC = new Float64Array(stride * (bh + 1));
  const ID = new Float64Array(stride * (bh + 1));
  const IC2 = new Float64Array(stride * (bh + 1));
  const ID2 = new Float64Array(stride * (bh + 1));
  const Lum = new Float32Array(bw * bh);
  for (let r = 0; r < bh; r += 1) {
    let sl = 0;
    let sc = 0;
    let sd = 0;
    let sc2 = 0;
    let sd2 = 0;
    for (let c = 0; c < bw; c += 1) {
      const p = (r * bw + c) * 4;
      const l = 0.299 * B[p] + 0.587 * B[p + 1] + 0.114 * B[p + 2];
      const cr = B[p] - B[p + 1];
      const cb = B[p + 1] - B[p + 2];
      Lum[r * bw + c] = l;
      sl += l;
      sc += cr;
      sd += cb;
      sc2 += cr * cr;
      sd2 += cb * cb;
      const o = (r + 1) * stride + c + 1;
      IL[o] = IL[o - stride] + sl;
      IC[o] = IC[o - stride] + sc;
      ID[o] = ID[o - stride] + sd;
      IC2[o] = IC2[o - stride] + sc2;
      ID2[o] = ID2[o - stride] + sd2;
    }
  }
  const box = (I, c, r, R) => {
    const c0 = Math.max(0, c - R);
    const c1 = Math.min(bw, c + R + 1);
    const r0 = Math.max(0, r - R);
    const r1 = Math.min(bh, r + R + 1);
    return (I[r1 * stride + c1] - I[r0 * stride + c1] - I[r1 * stride + c0] + I[r0 * stride + c0]) / ((c1 - c0) * (r1 - r0));
  };
  const clampShift = (v) => Math.max(-maxShift, Math.min(maxShift, v)) * K;
  const ink = zone.ink;
  // Siljigan joydagi bosma pikseli (bilinear, premultiplied)
  const sample = (fx, fy, out) => {
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const ax = fx - x0;
    const ay = fy - y0;
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 0;
    for (let k = 0; k < 4; k += 1) {
      const xx = x0 + (k & 1);
      const yy = y0 + (k >> 1);
      if (xx < 0 || yy < 0 || xx >= zone.w || yy >= zone.h) continue;
      const wt = ((k & 1) ? ax : 1 - ax) * ((k >> 1) ? ay : 1 - ay);
      const i = (yy * zone.w + xx) * 4;
      out[0] += ink[i] * wt;
      out[1] += ink[i + 1] * wt;
      out[2] += ink[i + 2] * wt;
      out[3] += ink[i + 3] * wt;
    }
  };
  const px = new Float32Array(4);
  const rowEnd = Math.min(bh, zone.y + zone.h + pad - by);
  const colEnd = Math.min(bw, zone.x + zone.w + pad - bx);
  for (let r = Math.max(1, zone.y - pad - by); r < rowEnd - 1; r += 1) {
    for (let c = Math.max(1, zone.x - pad - bx); c < colEnd - 1; c += 1) {
      // xromatika dispersiyasi katta — oyna rang chegarasini kesib o'tadi (yo'l-yo'l forma), burma emas
      const ec = box(IC2, c, r, Rs) - box(IC, c, r, Rs) ** 2;
      const ed = box(ID2, c, r, Rs) - box(ID, c, r, Rs) ** 2;
      const edge = Math.sqrt(Math.max(0, ec)) + Math.sqrt(Math.max(0, ed));
      const fold = Math.max(0, Math.min(1, 1 - (edge - 4) / 16));
      const gx = (box(IL, c + Rb, r, Rb) - box(IL, c - Rb, r, Rb)) / (2 * Rb / K);
      const gy = (box(IL, c, r + Rb, Rb) - box(IL, c, r - Rb, Rb)) / (2 * Rb / K);
      const fx = c + bx - zone.x - clampShift(gx * 0.35) * fold;
      const fy = r + by - zone.y - clampShift(gy * 0.35) * fold;
      sample(fx, fy, px);
      const alpha = px[3] * 0.95;
      if (alpha < 0.004) continue;
      const p = r * bw + c;
      const rel = Lum[p] / (box(IL, c, r, Rs) || 1);
      const shade = 1 + (Math.min(1.12, Math.max(minShade, rel)) - 1) * (0.3 + 0.7 * fold);
      const ir = px[0] / px[3];
      const ig = px[1] / px[3];
      const ib = px[2] / px[3];
      const inkL = 0.299 * ir + 0.587 * ig + 0.114 * ib;
      const sheen = Math.min(SHEEN_MAX, Math.max(0, rel - 1) * 90) * fold * (0.3 + 0.7 * (inkL / 255));
      const grain = ((((p + bx * 7 + by * 13) * 2654435761) >>> 0) % 9) - 4;
      const o = p * 4;
      B[o] = B[o] * (1 - alpha) + (ir * shade * 0.94 + B[o] * 0.06 + sheen + grain) * alpha;
      B[o + 1] = B[o + 1] * (1 - alpha) + (ig * shade * 0.94 + B[o + 1] * 0.06 + sheen + grain) * alpha;
      B[o + 2] = B[o + 2] * (1 - alpha) + (ib * shade * 0.94 + B[o + 2] * 0.06 + sheen + grain) * alpha;
    }
  }
  ctx.putImageData(base, bx, by);
}

export const ready = (im) => Boolean(im && im.complete && im.naturalWidth > 0);

// shortsNumber berilsa (bo'sh qator ham) shortikdagi raqam alohida; berilmasa — orqadagi raqam bilan bir xil
// Yamalgan joy: asl va yamalgan kadr farq qiladigan to'rtburchak (+2 px) — yuqori sifatli kadr ustiga faqat shu qism qo'yiladi
const patches = new WeakMap();
function patchBox(img, heal) {
  if (!patches.has(heal)) {
    const a = pixels(img).data.data, b = heal.data.data, w = heal.data.width;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let p = 0; p < a.length; p += 4) {
      if (a[p] === b[p] && a[p + 1] === b[p + 1] && a[p + 2] === b[p + 2]) continue;
      const i = p / 4, x = i % w, y = (i - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    patches.set(heal, x1 < 0 ? null : { x: x0 - 2, y: y0 - 2, w: x1 - x0 + 5, h: y1 - y0 + 5 });
  }
  return patches.get(heal);
}

// hi — shu kadrning yuqori sifatli nusxasi (bo'lmasa yoki yuklanmagan bo'lsa f-kadr chiziladi)
export function paint(canvas, img, frame, { name, number, shortsNumber, team, style }, backImg, hi = null) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // 45° da ko'zgudek chizilgan gerb doim yamalgan (raqam va gerb oyoqdan oyoqqa sakramasin, birinchi raqamda miltillamasin)
  const heal = healedFor(frame, img, backImg);
  if (hi && ready(hi)) {
    // yuqori sifatli kadr (h*.webp) — f-kadrning aynan HI× nusxasi, foni shaffof; o'lchovlar baribir 600×800 kadrda qoladi
    const k = hi.naturalWidth / img.naturalWidth;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(hi, CROP.x * k, CROP.y * k, CROP.w * k, CROP.h * k, 0, 0, canvas.width, canvas.height);
    const patch = heal && patchBox(img, heal);
    if (patch) {
      const K = canvas.width / CROP.w;
      ctx.drawImage(heal.canvas, patch.x, patch.y, patch.w, patch.h, (patch.x - CROP.x) * K, (patch.y - CROP.y) * K, patch.w * K, patch.h * K);
      // yamoq f-kadrdan (kulrang fonli) — forma chetiga tegsa, fon h-kadr alfasi bilan qirqiladi
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(hi, CROP.x * k, CROP.y * k, CROP.w * k, CROP.h * k, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }
  } else {
    ctx.drawImage(heal?.canvas ?? img, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, canvas.width, canvas.height);
  }
  if (!name && !number && !shortsNumber) return;
  const K = canvas.width / CROP.w;
  const { zones, mask } = printFor(frame, img, backImg, style.scale);
  // orqadagi raqam avval chiziladi: ism uning markaziga tekislanadi (yon burchakda ism yelka chetiga surilib qirqilmasin)
  const order = [...zones].sort((a, b) => (a.text === 'name') - (b.text === 'name'));
  let numberCenter = null;
  for (const z of order) {
    const text = z.text === 'name' ? name : z.shorts && shortsNumber !== undefined ? shortsNumber : number;
    if (!text) continue;
    // Shortikda klub rangi saqlanadi, agar admin raqam rangini o'zgartirmagan bo'lsa (shortik boshqa rangda)
    const color = z.text === 'name' ? style.nameColor
      : z.shorts && style.numberColor === team.ink && team.shortsInk ? team.shortsInk : style.numberColor;
    const layer = textLayer(text, z, style.font, color, z.shorts ? null : team.outline, K);
    // Shalvar: soyadagi oq mato fon bilan birga "fon" deb belgilanadi (fr) — raqam son o'rtasida, niqobsiz chiziladi
    const zone = warp(layer, z, z.pants ? null : mask, img.naturalWidth, K, canvas.width, canvas.height, true,
      z.text === 'name' ? numberCenter : null);
    if (zone && z.text === 'number' && !z.shorts) numberCenter = zone.x + zone.w / 2;
    if (zone) shadeInto(ctx, zone, K, z.shorts ? z.size : Infinity, true);
  }
}

/* Landing uchun: kadrdagi kulrang studiya foni shaffof bo'ladi — forma sayt foni ustida "suzib" turadi.
   Fon niqobi (matte.js) alfa sifatida ustiga 'destination-in' bilan qo'yiladi. */
const maskCanvases = new WeakMap();
const PANTS_CLOSE = 10;
function maskOf(img) {
  if (!maskCanvases.has(img)) {
    const { data, mask: garment } = pixels(img);
    // shalvarli kadrlarda yeng va tana orasidagi tor tirqishlar yopiladi (closeGaps)
    const pants = isPants(data);
    const mask = pants ? closeGaps(matte(garment, data, true), data, PANTS_CLOSE) : matte(garment, data, false);
    const canvasOf = (imageData) => {
      const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
      c.getContext('2d').putImageData(imageData, 0, 0);
      return c;
    };
    const alpha = new ImageData(img.naturalWidth, img.naturalHeight);
    // yumshatilgan chegaraning xira uchlari (fon soyasidan qolgan tuklar) kesiladi, chet esa ~2 px silliq qoladi
    for (let p = 0; p < mask.length; p += 1) alpha.data[p * 4 + 3] = Math.max(0, Math.min(255, ((mask[p] - 80) * 255) / 140));
    // forma chegarasi (kadr koordinatalarida) — konstruktorda formani qutiga sig'dirish uchun
    const w = img.naturalWidth;
    let x0 = w, y0 = img.naturalHeight, x1 = 0, y1 = 0;
    for (let p = 0; p < mask.length; p += 1) {
      if (mask[p] < 32) continue;
      const x = p % w, y = (p - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    maskCanvases.set(img, { alpha: canvasOf(alpha), edge: canvasOf(edgeColors(mask, data)), box });
  }
  return maskCanvases.get(img);
}
// h-kadrning foni oldindan olingan — chegara uning alfa kanalidan topiladi (matte hisoblanmaydi, ~1 s tejaladi).
// Katta surat createImageBitmap bilan asosiy oqimdan tashqarida ochiladi va kichraytiriladi.
const alphaBoxes = new WeakMap();
const boxJobs = new WeakMap();
export const hasBox = (hi) => alphaBoxes.has(hi);
export function measureBox(img, hi) {
  if (!boxJobs.has(hi)) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const scan = (src) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(src, 0, 0, w, h);
      const a = x.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let p = 0; p < w * h; p += 1) {
        if (a[p * 4 + 3] < 24) continue;
        const px = p % w, py = (p - px) / w;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      }
      alphaBoxes.set(hi, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    };
    const job = typeof createImageBitmap === 'function'
      ? createImageBitmap(hi, { resizeWidth: w, resizeHeight: h }).then((bmp) => { scan(bmp); bmp.close?.(); })
      : Promise.reject(new Error('no createImageBitmap'));
    boxJobs.set(hi, job.catch(() => scan(hi)));
  }
  return boxJobs.get(hi);
}
export const garmentBox = (img, hi = null) => (hi && alphaBoxes.has(hi) ? alphaBoxes.get(hi) : maskOf(img).box);

// hi berilsa (va yuklangan bo'lsa) hech narsa qilinmaydi — h-kadrning foni oldindan olib tashlangan (scripts/matte-kits.py)
export function cutout(canvas, img, hi = null) {
  if (hi && ready(hi)) return;
  const ctx = canvas.getContext('2d');
  const { alpha, edge } = maskOf(img);
  // chegara avval mato rangiga bo'yaladi (kulrang fon hoshiyasi yo'qoladi), keyin alfa niqob qo'yiladi
  ctx.drawImage(edge, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(alpha, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';
}

/* Kattalashtirilgan kadr uchun yengil o'tkirlashtirish (unsharp mask, 3×3). amount — kuchi (0 — o'chirilgan).
   Faqat rasm cho'zilganda chaqiriladi: JPEG shovqinini kuchaytirmaslik uchun kuchi kichik. */
// rect — faqat shu qism (kanvas piksellarida) o'tkirlashtiriladi
export function sharpen(canvas, amount, rect = { x: 0, y: 0, w: canvas.width, h: canvas.height }) {
  if (amount <= 0) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const rx = Math.max(0, Math.floor(rect.x)), ry = Math.max(0, Math.floor(rect.y));
  const w = Math.min(canvas.width - rx, Math.ceil(rect.w)), h = Math.min(canvas.height - ry, Math.ceil(rect.h));
  if (w < 3 || h < 3) return;
  const src = ctx.getImageData(rx, ry, w, h);
  const s = src.data;
  const out = new ImageData(new Uint8ClampedArray(s), w, h);
  const o = out.data;
  const row = w * 4;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * row + x * 4;
      // shaffof chet yonida o'tkirlashtirilmaydi — fon (0,0,0) atrofida qora/oq hoshiya chiqmasin
      if (Math.min(s[i - row - 1], s[i - row + 3], s[i - row + 7], s[i - 1], s[i + 3], s[i + 7], s[i + row - 1], s[i + row + 3], s[i + row + 7]) < 255) continue;
      for (let c = 0; c < 3; c += 1) {
        const k = i + c;
        const blur = (s[k - row - 4] + s[k - row] * 2 + s[k - row + 4] + s[k - 4] * 2 + s[k] * 4 + s[k + 4] * 2 + s[k + row - 4] + s[k + row] * 2 + s[k + row + 4]) / 16;
        o[k] = s[k] + (s[k] - blur) * amount;
      }
    }
  }
  ctx.putImageData(out, rx, ry);
}
