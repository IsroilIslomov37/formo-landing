import Reveal from "./components/Reveal.jsx";

// Bir necha joyda takrorlanadigan Tailwind klass to'plamlari

// Butun sayt (sarlavha, bo'limlar, footer) uchun yagona konteyner
export const wrap = "mx-auto w-full max-w-[1440px] pl-[max(20px,4vw,env(safe-area-inset-left))] pr-[max(20px,4vw,env(safe-area-inset-right))]";
export const section = "pb-[clamp(56px,8vw,112px)] scroll-mt-[var(--header-h)]";
export const kicker = "inline-flex items-center gap-2 font-body font-bold text-[11.5px] leading-none tracking-[.14em] uppercase text-accent";
export const glassCard = "rounded-2xl border border-line bg-[#0B1230]/80 backdrop-blur-md shadow-[0_24px_60px_-28px_rgb(0_0_0/.85)]";

const btn = "mag inline-flex items-center justify-center gap-[.55em] font-display font-bold text-[14px] leading-none tracking-[.01em] px-[24px] py-[16px] rounded-[12px] border no-underline cursor-pointer whitespace-nowrap max-[480px]:px-5 max-[480px]:py-3.5 max-[480px]:text-[13px] max-[480px]:whitespace-normal max-[480px]:text-center transition duration-200 hover:-translate-y-px active:translate-y-px";
export const btnAccent = `${btn} border-gold-hi/40 text-[#070B1E] bg-gradient-to-br from-[#F8CD78] via-[#F2A33A] to-[#D48926] shadow-[0_14px_34px_-10px_rgb(242_163_58/.55)] hover:brightness-105 hover:shadow-[0_18px_40px_-10px_rgb(242_163_58/.7)]`;
export const btnOutline = `${btn} border-accent/70 text-accent bg-accent/5 hover:bg-accent/12`;
export const btnQuiet = `${btn} border-line text-ink bg-surface/80 hover:border-[rgb(150_165_255/.35)] hover:bg-surface`;

// To'r ustunlari soni: oxirgi qatorda bitta element yolg'iz qolmasin.
export function cols(n, max) {
  let best = max;
  let gap = Infinity;
  for (const c of [max, max + 1, max - 1]) {
    if (c < 2) continue;
    const g = c - (n % c || c);
    if (g < gap) { best = c; gap = g; }
  }
  return Math.min(best, n);
}

// cols() ni har bir ekran chegarasi uchun CSS o'zgaruvchilariga aylantiradi (--c<max>)
export const colVars = (n, ...maxes) => Object.fromEntries(maxes.map((m) => [`--c${m}`, cols(n, m)]));

export function SecHead({ kicker: k, title, children, right }) {
  return (
    <Reveal className="flex flex-wrap items-end justify-between gap-6 mb-[clamp(24px,3.5vw,44px)]">
      <div className="flex flex-col gap-3 max-w-[44rem] min-w-0">
        <span className={kicker}>{k}</span>
        <h2 className="font-display font-bold text-[clamp(26px,3.6vw,46px)] leading-[1.06] tracking-[-.03em] m-0 text-balance">{title}</h2>
        {children && <p className="m-0 text-muted font-medium text-[15.5px] max-w-[38em] line-clamp-2 max-[640px]:line-clamp-3">{children}</p>}
      </div>
      {right}
    </Reveal>
  );
}
