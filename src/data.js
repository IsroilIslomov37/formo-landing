import { INSTAGRAM_URL as INSTAGRAM, PHONE, TELEGRAM_URL as TELEGRAM } from "../site.config.js";

export { INSTAGRAM, TELEGRAM };

// Kompaniya ma'lumotlari: /contact/ va /terms/ sahifalarida ko'rinadi.
// Bo'sh qator ("") bo'lsa ko'rsatilmaydi.
export const COMPANY = {
  legalName: "YaTT Akmaljon Mordayev",
  inn: "",
  address: "",
  phone: PHONE,
  email: "",
};

// Footer ustunlari: sarlavha (i18n `footer.cols`) va sahifalar (i18n PAGES kalitlari)
export const FOOTER_COLS = [
  ["company", ["about", "contact"]],
  ["help", ["help", "faq", "support"]],
  ["legal", ["privacy", "terms", "cookies", "delete-account"]],
];

// Formo backend (mobil ilova bilan bir xil). Boshqa server uchun: VITE_API_URL.
// Backenddagi FRONTEND_URL (CORS) ro'yxatida shu sayt domeni bo'lishi kerak. Dev'da vite proxy (vite.config.js) ishlatiladi.
export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "/api" : "https://api.formo.uz/api")).replace(/\/+$/, "");

// Hikoya bosqichlarining boshlanish sekundi (nomlari i18n.jsx da)
export const CHAPTERS = [0, 10, 20, 32, 44, 54, 66];
export const TOTAL = 82;

export const NAV_HREFS = ["#jarayon", "#konstruktor", "#qanday", "#formalar"];

// Hero slayderidagi asosiy formalar (rangli nuqtalar bilan almashadi)
export const HERO_DOTS = [
  { id: "fcb", color: "#2D4FA8" },
  { id: "mu", color: "#C82333" },
  { id: "rm", color: "#ECEEF5" },
  { id: "uz", color: "#1FB5A0" },
  { id: "ar", color: "#58A6E8" },
];

export const SIZES = ["S", "M", "L", "XL", "XXL", "3XL"];

// O'lcham jadvali (bo'y va vazn bo'yicha maslahat)
export const SIZE_GUIDE = [
  { size: "S", height: "160–170", weight: "55–65" },
  { size: "M", height: "170–176", weight: "65–74" },
  { size: "L", height: "176–182", weight: "74–83" },
  { size: "XL", height: "182–188", weight: "83–92" },
  { size: "XXL", height: "188–194", weight: "92–102" },
  { size: "3XL", height: "194+", weight: "102+" },
];

// Tayyor namunalar: raqam va forma (kit360/render.js TEAMS id; nomlari `kit.presets` da)
export const PRESETS = [
  { number: "10", team: "fcb" },
  { number: "17", team: "uz" },
  { number: "7", team: "mu" },
  { number: "9", team: "rm" },
  { number: "99", team: "ar" },
];
