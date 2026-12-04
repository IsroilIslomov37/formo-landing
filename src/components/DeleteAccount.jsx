import { useState } from "react";
import { PATHS, pagePath, useLang } from "../i18n.jsx";
import { API_URL } from "../data.js";
import { wrap, section, kicker, btnAccent, btnQuiet } from "../ui.jsx";

// "+998 90 123-45-67", "901234567", "998901234567" -> "+998901234567" (noto'g'ri bo'lsa null)
function normalizePhone(raw) {
  const d = raw.replace(/\D/g, "");
  const full = d.length === 9 ? "998" + d : d;
  return /^998\d{9}$/.test(full) ? "+" + full : null;
}

// Backend xatosida `message` matn yoki matnlar ro'yxati bo'ladi (ValidationPipe)
async function api(path, { body, token, method = "POST" } = {}) {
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

const input = "w-full px-4 py-3.5 rounded-xl border border-line bg-bg/60 text-ink font-semibold text-[17px] outline-none transition-colors placeholder:text-muted/60 focus:border-accent";
const label = "block mb-2 text-sm font-bold text-ink";

/**
 * /delete-account/ — Formo ilovasi akkauntini o'chirish (Google Play / App Store talabi).
 * Mobil ilovadagi kirish oqimi takrorlanadi: telefon -> Telegram bot kodi -> sessiya -> DELETE /auth/me.
 */
export default function DeleteAccount() {
  const { t, lang } = useLang();
  const D = t.deleteAccount;
  const [step, setStep] = useState("phone"); // phone | code | done
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.api ? e.message : D.errNetwork);
    } finally {
      setBusy(false);
    }
  };

  const start = (e) => {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!p) return setError(D.errPhone);
    run(async () => {
      setChallenge(await api("/auth/telegram/start", { body: { phone: p } }));
      setCode("");
      setStep("code");
    });
  };

  const remove = (e) => {
    e.preventDefault();
    run(async () => {
      const { accessToken } = await api("/auth/telegram/verify", { body: { challengeId: challenge.challengeId, code } });
      try {
        await api("/auth/me", { method: "DELETE", token: accessToken });
      } catch (err) {
        // o'chirilmadi (masalan, faol buyurtma bor) — ochilgan sessiya yopiladi, kod esa ishlatib bo'lingan
        api("/auth/logout", { token: accessToken }).catch(() => {});
        setStep("phone");
        throw err;
      }
      setStep("done");
    });
  };

  return (
    <section className={`pt-[clamp(40px,6vw,88px)] ${section}`}>
      <div className={`${wrap} grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[clamp(28px,5vw,80px)] items-start max-[960px]:grid-cols-1`}>
        <div>
          <span className={kicker}>{D.kicker}</span>
          <h1 className="font-display font-bold text-[clamp(26px,3vw,46px)] leading-[1.08] tracking-[-.03em] mt-4 mb-4 text-balance">{D.title}</h1>
          <p className="m-0 text-muted font-medium max-w-[34em]">{D.intro}</p>

          <h2 className="font-display font-semibold text-lg mt-8 mb-3">{D.deletedTitle}</h2>
          <ul className="list-none p-0 m-0 flex flex-col gap-2.5">
            {D.deleted.map((li) => (
              <li key={li} className="flex gap-3 px-4 py-3 rounded-xl bg-bg2 border border-line text-[15px] font-medium leading-snug">
                <i className="shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-accent"></i>{li}
              </li>
            ))}
          </ul>
          <h2 className="font-display font-semibold text-lg mt-8 mb-3">{D.keptTitle}</h2>
          <p className="m-0 text-muted font-medium max-w-[34em]">{D.kept}</p>
          <a href={pagePath(lang, "privacy")} className="inline-block mt-6 text-sm font-semibold text-ink underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">{t.privacy.link}</a>
        </div>

        <div className="p-[clamp(20px,3vw,36px)] rounded-[22px] border border-line bg-bg2 bg-[radial-gradient(380px_220px_at_100%_0%,#16225F_0%,transparent_70%)]">
          {step === "done" ? (
            <div role="status">
              <span className="grid place-items-center w-12 h-12 rounded-xl bg-teal/15 text-teal">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-6 h-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <h2 className="font-display font-semibold text-xl mt-5 mb-2">{D.doneTitle}</h2>
              <p className="m-0 text-muted font-medium">{D.doneText}</p>
              <a className={`${btnQuiet} mt-6`} href={PATHS[lang]}>{D.home}</a>
            </div>
          ) : step === "phone" ? (
            <form onSubmit={start} noValidate>
              <label htmlFor="del-phone" className={label}>{D.phoneLabel}</label>
              <input
                id="del-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67"
                value={phone} onChange={(e) => setPhone(e.target.value)} className={input}
              />
              <span className="block mt-2 text-[13px] text-muted font-medium">{D.phoneHint}</span>
              <label className="flex gap-3 mt-6 text-[15px] font-medium leading-snug cursor-pointer">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="shrink-0 w-5 h-5 mt-0.5 accent-[var(--color-accent)]" />
                {D.confirm}
              </label>
              {error && <p role="alert" className="mt-5 mb-0 px-4 py-3 rounded-xl border border-[#C9383F]/40 bg-[#C9383F]/10 text-[15px] font-semibold text-[#FF8A8F]">{error}</p>}
              <button type="submit" disabled={!agree || busy} className={`${btnAccent} w-full mt-6 disabled:opacity-40 disabled:pointer-events-none`}>
                {busy ? D.busy : D.send}
              </button>
            </form>
          ) : (
            <form onSubmit={remove} noValidate>
              <p className="m-0 text-[15px] font-medium leading-relaxed">{D.step2}</p>
              <a className={`${btnQuiet} w-full mt-5`} href={challenge.deepLink} target="_blank" rel="noopener noreferrer">{D.openBot}</a>
              <label htmlFor="del-code" className={`${label} mt-6`}>{D.codeLabel}</label>
              <input
                id="del-code" inputMode="numeric" autoComplete="one-time-code" maxLength={5} placeholder="•••••"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={`${input} text-center tracking-[.5em] font-display`}
              />
              {error && <p role="alert" className="mt-5 mb-0 px-4 py-3 rounded-xl border border-[#C9383F]/40 bg-[#C9383F]/10 text-[15px] font-semibold text-[#FF8A8F]">{error}</p>}
              <button type="submit" disabled={code.length !== 5 || busy} className={`${btnAccent} w-full mt-6 border-[#C9383F]! text-[#FF8A8F]! hover:bg-[#C9383F]/10! disabled:opacity-40 disabled:pointer-events-none`}>
                {busy ? D.busy : D.submit}
              </button>
              <button type="button" onClick={() => { setStep("phone"); setError(""); }} className="block mx-auto mt-4 bg-transparent border-0 text-sm font-semibold text-muted underline underline-offset-4 cursor-pointer hover:text-ink">
                {D.back}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
