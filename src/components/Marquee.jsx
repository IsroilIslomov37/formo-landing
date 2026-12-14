import { useLang } from "../i18n.jsx";

function Row({ hidden, words }) {
  return (
    <ul className="flex flex-none items-center gap-6 pr-6 m-0 p-0 list-none" aria-hidden={hidden || undefined}>
      {words.map((w, i) => (
        <li key={w} className="flex items-center gap-6">
          <span
            className={`px-4 py-2 rounded-full border text-[12px] font-display font-bold uppercase tracking-[.08em] whitespace-nowrap transition-colors ${
              i % 2
                ? "border-accent/40 bg-accent/10 text-accent"
                : "border-line bg-[#0B1230]/80 text-ink/90"
            }`}
          >
            {w}
          </span>
          <span aria-hidden="true" className="size-1.5 rotate-45 bg-accent/70 shrink-0"></span>
        </li>
      ))}
    </ul>
  );
}

export default function Marquee() {
  const words = useLang().t.marquee;
  return (
    <div className="group overflow-hidden border-y border-line bg-[#090F29]/75 backdrop-blur-sm py-4 my-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
      <div className="flex w-max will-change-transform animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        <Row words={words} />
        <Row hidden words={words} />
      </div>
    </div>
  );
}
