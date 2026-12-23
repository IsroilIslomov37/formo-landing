import { API_URL } from "./data.js";

// "+998 90 123-45-67", "901234567", "998901234567" -> "+998901234567" (noto'g'ri bo'lsa null)
export function normalizePhone(raw) {
  const d = raw.replace(/\D/g, "");
  const full = d.length === 9 ? "998" + d : d;
  return /^998\d{9}$/.test(full) ? "+" + full : null;
}

// Backend xatosida `message` matn yoki matnlar ro'yxati bo'ladi (ValidationPipe)
export async function api(path, { body, token, method = "POST" } = {}) {
  const res = await fetch(API_URL + path, {
    method,
    headers: { ...(body && { "Content-Type": "application/json" }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message[0] : data.message;
    throw Object.assign(new Error(msg || res.statusText), { api: true });
  }
  return data;
}

// Backend'dagi viloyat kodlari (shop/regions.ts) — yetkazish narxi shundan
export const REGIONS = [
  ["TOSHKENT_SHAHRI", "Toshkent shahri"],
  ["TOSHKENT_VILOYATI", "Toshkent viloyati"],
  ["ANDIJON", "Andijon"],
  ["BUXORO", "Buxoro"],
  ["FARGONA", "Farg'ona"],
  ["JIZZAX", "Jizzax"],
  ["XORAZM", "Xorazm"],
  ["NAMANGAN", "Namangan"],
  ["NAVOIY", "Navoiy"],
  ["QASHQADARYO", "Qashqadaryo"],
  ["SAMARQAND", "Samarqand"],
  ["SIRDARYO", "Sirdaryo"],
  ["SURXONDARYO", "Surxondaryo"],
  ["QORAQALPOGISTON", "Qoraqalpog'iston Respublikasi"],
];
