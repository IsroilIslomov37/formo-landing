// Sayt manzili. Haqiqiy domen bo'lsa SITE_URL muhit o'zgaruvchisi yoki shu qiymatni almashtiring.
export const SITE_URL = (typeof process !== "undefined" && process.env?.SITE_URL ? process.env.SITE_URL : "https://formo.uz").replace(/\/$/, "");
export const TELEGRAM_URL = "https://t.me/formo_uz";
export const PLAY_URL = "https://play.google.com/store/apps/details?id=uz.zolvi.formo";
export const INSTAGRAM_URL = "https://www.instagram.com/formo.uz";
export const PHONE = "+998 70 520 78 78";
export const LEGAL_NAME = "YaTT Akmaljon Mordayev";
