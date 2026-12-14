import data from "./catalog.json";
import { TEAMS } from "./kit360/render.js";

// Formo API katalogi (scripts/fetch-catalog.mjs build paytida yangilaydi): Forma 360° suratlari bor klublar,
// har birida sotuvdagi formalar. Kadrlar varianti: uzun yeng + shalvar — "l", qolgani — "f".
// Bir klubda bir xil ko'rinishdagi ikki forma bo'lsa (masalan, ikkalasi ham kalta yeng), birinchisi olinadi.
const LONG = new Set(["es", "ar", "fr", "en", "pt", "uz", "de", "rm", "fcb", "mu", "psg", "mci"]);
const variantOf = (club, kit) => (kit.sleeve === "LONG" && kit.bottom === "PANTS" && LONG.has(club.kit360Id) ? "l" : "f");

export const CATALOG = TEAMS
  .map((team) => {
    const club = data.clubs.find((c) => c.kit360Id === team.id);
    if (!club) return null;
    const kits = [];
    for (const kit of club.kits) {
      const v = variantOf(club, kit);
      if (!kits.some((k) => k.variant === v)) kits.push({ ...kit, variant: v });
    }
    kits.sort((a, b) => a.variant.localeCompare(b.variant));
    return { team, club, kits };
  })
  .filter(Boolean);

export const formatPrice = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
