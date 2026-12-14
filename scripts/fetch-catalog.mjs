// Build'dan oldin ishlaydi: Formo API'dan Forma 360° suratlari bor klublar va ularning formalari (narx, o'lcham)
// olinadi va src/catalog.json ga yoziladi. API ishlamasa — avvalgi (repodagi) nusxa qoladi, build to'xtamaydi.
import fs from "node:fs";
import path from "node:path";

const API = (process.env.VITE_API_URL || "https://api.formo.uz/api").replace(/\/+$/, "");
const out = path.resolve("src/catalog.json");

async function get(url) {
  const res = await fetch(API + url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

// Faqat sayt ko'rsatadigan maydonlar — ilova uchun ichki ma'lumotlar (sotuv soni va h.k.) olinmaydi
const kitOf = (k) => ({
  id: k.id, label: k.label, sleeve: k.sleeve, bottom: k.bottom, includes: k.includes,
  price: k.price, print: k.priceBreakdown?.print ?? 0,
  sizes: k.sizes.map((s) => ({ size: s.size, price: s.price, available: s.available && !s.soldOut })),
});

try {
  const { items } = await get("/catalog/clubs?kit360=true&limit=50");
  const clubs = [];
  for (const c of items) {
    const club = await get(`/catalog/clubs/${c.id}`);
    const kits = club.kits.filter((k) => !k.soldOut).map(kitOf);
    if (kits.length) clubs.push({ id: club.id, kit360Id: club.kit360Id, name: club.name, type: club.type, league: club.league, kits });
  }
  if (!clubs.length) throw new Error("bo'sh katalog");
  fs.writeFileSync(out, JSON.stringify({ updatedAt: new Date().toISOString().slice(0, 10), clubs }, null, 2) + "\n");
  console.log(`catalog.json: ${clubs.length} ta klub, ${clubs.reduce((n, c) => n + c.kits.length, 0)} ta forma`);
} catch (e) {
  if (!fs.existsSync(out)) throw e;
  console.warn(`catalog.json yangilanmadi (${e.message}) — avvalgi nusxa ishlatiladi`);
}
