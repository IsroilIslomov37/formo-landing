import { useEffect } from "react";
import { useLang } from "../i18n.jsx";
import { kitsSettled } from "./KitCanvas.jsx";

// Intro index.html'da statik turadi (JS yuklanmasdan chiqadi), bu yerda faqat ketishini boshqaramiz.
// Animatsiyalar faqat transform/opacity — sahifa hydrate bo'layotganda ham GPU'da tekis yuradi.
const MIN_MS = 900;
const MAX_MS = 4000;
const OUT_MS = 600;

export default function Intro({ onDone }) {
  const { t } = useLang();

  useEffect(() => {
    const el = document.getElementById("intro");
    if (!el) { onDone(); return; }
    history.scrollRestoration = "manual";
    scrollTo(0, 0);

    const skip = el.querySelector("button");
    if (skip) { skip.textContent = t.skip; skip.tabIndex = 0; }

    let left = false;
    let finishing = false;
    let raf = 0;
    const timers = [];
    const leave = () => {
      if (left) return;
      left = true;
      el.classList.add("out");
      // kontent parda ko'tarila boshlagach kiradi
      timers.push(setTimeout(onDone, 160));
      timers.push(setTimeout(() => el.remove(), OUT_MS + 60));
    };
    // hisoblagich 100% ga yetgach, keyingi kadrda parda ko'tariladi
    const finish = () => {
      if (finishing) return;
      finishing = true;
      Promise.resolve(window.__introDone?.()).then(() => {
        raf = requestAnimationFrame(() => { raf = requestAnimationFrame(leave); });
      });
    };

    // birinchi formalar chizib bo'linmaguncha parda turadi — og'ir chizish parda ostida o'tadi, ko'tarilishi qotmaydi
    const wait = (ms) => new Promise((r) => timers.push(setTimeout(r, Math.max(0, ms - performance.now()))));
    Promise.all([wait(MIN_MS), Promise.race([kitsSettled(), wait(MAX_MS)])]).then(finish);
    skip?.addEventListener("click", leave);

    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      skip?.removeEventListener("click", leave);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
