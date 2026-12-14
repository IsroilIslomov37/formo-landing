import { LANGS, useLang } from "../i18n.jsx";

// UZ | RU | EN tanlagich
export default function LangSwitch({ className = "" }) {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.langAria} className={`inline-flex items-center p-0.5 rounded-xl border border-line bg-[#0B1230]/80 ${className}`}>
      {LANGS.map((l, idx) => (
        <span key={l.id} className="inline-flex items-center">
          {idx > 0 && <span aria-hidden="true" className="h-3 w-px bg-line"></span>}
          <button
            type="button" lang={l.id} title={l.name}
            aria-pressed={lang === l.id}
            onClick={() => setLang(l.id)}
            className="px-2.5 py-2 rounded-lg border-0 bg-transparent font-display font-semibold text-[11px] leading-none text-muted cursor-pointer transition-colors hover:text-ink aria-pressed:text-accent"
          >{l.label}</button>
        </span>
      ))}
    </div>
  );
}
