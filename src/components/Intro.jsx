import { useEffect } from "react";
import { useLang } from "../i18n.jsx";

// Intro index.html'da statik turadi (JS yuklanmasdan chiqadi), bu yerda faqat ketishini boshqaramiz.
// Animatsiyalar faqat transform/opacity — sahifa hydrate bo'layotganda ham GPU'da tekis yuradi.
const MIN_MS = 1000;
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
    const timers = [];
    const leave = () => {
      if (left) return;
      left = true;
      el.classList.add("out");
      // kontent parda ko'tarila boshlagach kiradi
      timers.push(setTimeout(onDone, 160));
      timers.push(setTimeout(() => el.remove(), OUT_MS + 60));
    };

    // hydrate'dan keyingi og'ir kadrlar o'tib ketsin, keyin parda ko'tariladi
    const wait = Math.max(0, MIN_MS - performance.now());
    let raf = 0;
    timers.push(setTimeout(() => {
      raf = requestAnimationFrame(() => { raf = requestAnimationFrame(leave); });
    }, wait));
    skip?.addEventListener("click", leave);

    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      skip?.removeEventListener("click", leave);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
