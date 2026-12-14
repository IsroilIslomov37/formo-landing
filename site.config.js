// Sayt manzili. Haqiqiy domen bo'lsa SITE_URL muhit o'zgaruvchisi yoki shu qiymatni almashtiring.
export const SITE_URL = (typeof process !== "undefined" && process.env?.SITE_URL ? process.env.SITE_URL : "https://formo.uz").replace(/\/$/, "");
export const TELEGRAM_URL = "https://t.me/formo_uz";
export const INSTAGRAM_URL = "https://www.instagram.com/formo.uz";
export const PHONE = "+998 90 520 03 50";
export const LEGAL_NAME = "YaTT Akmaljon Mordayev";
