/* Landing uchun fonni olib tashlash (alfa niqob). Asos — garmentMask (oq va soyadagi oq matoni fondan to'g'ri ajratadi),
   lekin u bosma uchun yasalgan: chetlarda fon soyasining ingichka "tuklari" va alohida dog'lar qoladi. Shu yerda:
   0) (faqat shalvarli kadrlar) chetga bog'langan, fon rangiga juda yaqin (RGB farqi ≤ BG_TOL) piksellar va undan silliq davom etuvchi yer soyasi — fon;
      chetga bog'lanmagan, lekin aynan fon rangidagi yirik bo'laklar (oyoqlar orasi) ham fon — uzun yengli kadrlarda garmentMask
      JPEG bloklarini mato deb qoldiradi, ular shu bilan ketadi (oq mato fondan ancha yorug', unga yetib bormaydi);
   1) ochish (eroziya ERODE px → dilatatsiya GROW px): ingichka tuklar ketadi, chet esa (ERODE − GROW) px ichkariga
      siljiydi — garmentMask chetida qoladigan kulrang fon hoshiyasi ko'rinmaydi;
   2) MIN_PART pikseldan kichik bo'laklar — dog', olib tashlanadi;
   3) chegara 5×5 yumshatiladi (kattalashtirilganda zinapoya ko'rinmasin). Natija Uint8Array (0..255), kadr o'lchamida. */
const ERODE = 5;
const GROW = 2;
const MIN_PART = 1500;
const BG_TOL = 10;
// fondan davom etuvchi yer soyasi: neytral, fondan SHADOW gacha qorong'i, qo'shnilar orasida STEP dan kam farq
const SHADOW = 40;
// chetga bog'lanmagan, lekin aynan fon rangidagi (≤ HOLE_TOL) yirik bo'lak — oyoqlar/qo'llar orasidagi fon
const HOLE_TOL = 4;
const HOLE_MIN = 400;
const STEP = 3;

// Kvadrat oyna bo'yicha min/max (ajraluvchi: avval qator, keyin ustun)
function morph(src, w, h, r, isMax) {
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  const pick = isMax ? (a, b) => a | b : (a, b) => a & b;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = src[y * w + x];
      for (let d = 1; d <= r; d += 1) {
        v = pick(v, src[y * w + Math.max(0, x - d)]);
        v = pick(v, src[y * w + Math.min(w - 1, x + d)]);
      }
      tmp[y * w + x] = v;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = tmp[y * w + x];
      for (let d = 1; d <= r; d += 1) {
        v = pick(v, tmp[Math.max(0, y - d) * w + x]);
        v = pick(v, tmp[Math.min(h - 1, y + d) * w + x]);
      }
      out[y * w + x] = v;
    }
  }
  return out;
}

// pants — uzun yeng + shalvar kadri: 0-qadam (fon rangi, yer soyasi, oyoqlar orasi) faqat shu kadrlarda.
// Kalta yengli kadrlarda garmentMask o'zi yetarli, soyadagi oq mato esa fon rangiga juda yaqin — u teshilib qolardi.
export function matte(garment, { data, width: w, height: h }, pants = false) {
  const n = w * h;
  let fg = new Uint8Array(n);
  for (let p = 0; p < n; p += 1) fg[p] = garment[p] > 127 ? 1 : 0;

  // fon rangi — to'rt burchakdan (kadr hoshiyasi bir xil kulrang)
  const bg = [0, 1, 2].map((c) => [0, w - 1, (h - 1) * w, n - 1].reduce((a, p) => a + data[p * 4 + c], 0) / 4);
  const lum = (p) => 0.299 * data[p * 4] + 0.587 * data[p * 4 + 1] + 0.114 * data[p * 4 + 2];
  const bgL = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
  const isShadow = (p) => {
    const d = lum(p) - bgL;
    return d > -SHADOW && d <= 2 && Math.max(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) - Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) <= 5;
  };
  const isBg = (p) => Math.abs(data[p * 4] - bg[0]) <= BG_TOL && Math.abs(data[p * 4 + 1] - bg[1]) <= BG_TOL && Math.abs(data[p * 4 + 2] - bg[2]) <= BG_TOL;
  const queue = new Int32Array(n);
  const flood = new Uint8Array(n);
  let head = 0;
  let tail = 0;
  if (pants) for (const p of [0, w - 1, (h - 1) * w, n - 1]) { flood[p] = 1; queue[tail++] = p; }
  while (head < tail) {
    const p = queue[head++];
    fg[p] = 0;
    const x = p % w;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q >= 0 && q < n && !flood[q] && (isBg(q) || (isShadow(q) && Math.abs(lum(q) - lum(p)) <= STEP))) { flood[q] = 1; queue[tail++] = q; }
    }
  }
  fg = morph(morph(fg, w, h, ERODE, false), w, h, GROW, true);

  const exact = (p) => Math.abs(data[p * 4] - bg[0]) <= HOLE_TOL && Math.abs(data[p * 4 + 1] - bg[1]) <= HOLE_TOL && Math.abs(data[p * 4 + 2] - bg[2]) <= HOLE_TOL;
  for (let s = 0; pants && s < n; s += 1) {
    if (flood[s] || !exact(s)) continue;
    head = 0;
    tail = 0;
    queue[tail++] = s;
    flood[s] = 1;
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q >= 0 && q < n && !flood[q] && exact(q)) { flood[q] = 1; queue[tail++] = q; }
      }
    }
    if (tail >= HOLE_MIN) for (let i = 0; i < tail; i += 1) fg[queue[i]] = 0;
  }

  // bog'langan bo'laklar: kichiklari dog'
  const seen = new Uint8Array(n);
  for (let s = 0; s < n; s += 1) {
    if (!fg[s] || seen[s]) continue;
    head = 0;
    tail = 0;
    queue[tail++] = s;
    seen[s] = 1;
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q >= 0 && q < n && fg[q] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
      }
    }
    if (tail < MIN_PART) for (let i = 0; i < tail; i += 1) fg[queue[i]] = 0;
  }

  // 5×5 yumshatish: kattalashtirilganda zinapoya ko'rinmaydi (chetdagi rang edgeColors bilan tozalanadi)
  const out = new Uint8Array(n);
  for (let y = 2; y < h - 2; y += 1) {
    for (let x = 2; x < w - 2; x += 1) {
      const p = y * w + x;
      let sum = 0;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) sum += fg[p + dy * w + dx];
      out[p] = Math.round((sum / 25) * 255);
    }
  }
  return out;
}

/* Chet rangini tozalash: yarim shaffof chegara piksellarida studiya fonining kulrangi aralashgan — sayt foni ustida
   kulrang hoshiya bo'lib ko'rinadi. Chegaradagi har bir pikselga eng yaqin to'liq mato pikselining rangi beriladi.
   Natija: chegara piksellari (alfa 255, mato rangida), qolganlari shaffof — 'source-atop' bilan ustidan chiziladi. */
export function edgeColors(mask, { data, width: w, height: h }) {
  const n = w * h;
  const out = new ImageData(w, h);
  const o = out.data;
  const done = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (let p = 0; p < n; p += 1) {
    if (mask[p] === 255) { done[p] = 1; queue[tail++] = p; }
  }
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= n || done[q] || mask[q] === 0) continue;
      done[q] = 1;
      // manba: yadro bo'lsa — o'z rangi, chegara bo'lsa — allaqachon tozalangan rangi
      const s = mask[p] === 255 ? data : o;
      o[q * 4] = s[p * 4];
      o[q * 4 + 1] = s[p * 4 + 1];
      o[q * 4 + 2] = s[p * 4 + 2];
      o[q * 4 + 3] = 255;
      queue[tail++] = q;
    }
  }
  return out;
}



/* Shalvarli (uzun yengli) kadrlarda oq mato soyasi (yeng va tana orasi, yoqa ichi) studiya fonining aynan o'zi (≈180,181,183) —
   rang bo'yicha ajratib bo'lmaydi, matte() u yerni "tishlab" ketadi. Morfologik yopish (r px kengaytirish, so'ng qisqartirish)
   2r dan tor tirqishlarni to'ldiradi, lekin faqat och (oq) mato yonida: rangli formada qo'l va tana orasidagi haqiqiy
   bo'shliq kulrang "parda" bo'lib qolmasin. Natija 5×5 yumshatiladi. */
const LIGHT = 200;
export function closeGaps(mask, { data, width: w, height: h }, r) {
  const n = w * h;
  const bin = new Uint8Array(n);
  const light = new Uint8Array(n);
  for (let p = 0; p < n; p += 1) {
    bin[p] = mask[p] > 127 ? 1 : 0;
    const R = data[p * 4], G = data[p * 4 + 1], B = data[p * 4 + 2];
    light[p] = bin[p] && Math.min(R, G, B) >= LIGHT && Math.max(R, G, B) - Math.min(R, G, B) <= 30 ? 1 : 0;
  }
  const closed = morph(morph(bin, w, h, r, true), w, h, r, false);
  const zone = morph(light, w, h, r, true);
  const fg = new Uint8Array(n);
  for (let p = 0; p < n; p += 1) fg[p] = bin[p] || (closed[p] && zone[p]) ? 1 : 0;
  const out = new Uint8Array(n);
  for (let y = 2; y < h - 2; y += 1) {
    for (let x = 2; x < w - 2; x += 1) {
      const p = y * w + x;
      let sum = 0;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) sum += fg[p + dy * w + dx];
      out[p] = Math.round((sum / 25) * 255);
    }
  }
  return out;
}
