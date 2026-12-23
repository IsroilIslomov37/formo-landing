import { useEffect, useRef, useState } from "react";
import { pagePath, useLang } from "../i18n.jsx";
import { api, normalizePhone, REGIONS } from "../api.js";
import { formatPrice } from "../catalog.js";
import { TELEGRAM } from "../data.js";
import { btnAccent, btnQuiet } from "../ui.jsx";

const input = "w-full px-4 py-3 rounded-xl border border-line bg-bg/70 text-ink font-semibold text-[16px] outline-none transition-colors placeholder:text-muted/60 focus:border-accent";
const label = "block mb-1.5 text-[13px] font-bold text-ink";

/**
 * Saytdan buyurtma: ism, telefon, viloyat va manzil -> POST /web/orders. Buyurtma admin panelga NEW holatida
 * tushadi, operator qo'ng'iroq qilib tasdiqlaydi. `order` — konstruktorda tanlangan forma.
 */
export default function OrderDialog({ open, onClose, order }) {
  const { t, lang } = useLang();
  const O = t.orderForm;
  const ref = useRef(null);
  const [form, setForm] = useState({ name: "", phone: "", region: "TOSHKENT_SHAHRI", address: "", comment: "", website: "" });
  const [state, setState] = useState({ busy: false, error: "", code: null });

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setState({ busy: false, error: "", code: null });
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  // o'lcham shu oynada ham tanlanadi (konstruktordagi tanlov bilan bir xil holat); tugagan o'lcham tanlanmaydi
  const picked = order.sizes.find((s) => s.size === order.size && s.available) ? order.size : null;
  const total = (picked ? order.sizePrice(picked) : order.unitPrice) * order.quantity;

  async function submit(e) {
    e.preventDefault();
    if (!picked) return setState({ busy: false, error: O.pickSize, code: null });
    const phone = normalizePhone(form.phone);
    if (!phone) return setState({ busy: false, error: O.badPhone, code: null });
    setState({ busy: true, error: "", code: null });
    try {
      const res = await api("/web/orders", {
        body: {
          kitId: order.kitId,
          size: picked,
          quantity: order.quantity,
          printName: order.printName || undefined,
          printNumber: order.printNumber || undefined,
          name: form.name,
          phone,
          region: form.region,
          address: form.address,
          comment: form.comment || undefined,
          website: form.website || undefined,
        },
      });
      setState({ busy: false, error: "", code: res.code || "—" });
    } catch (err) {
      setState({ busy: false, error: err.api ? err.message : O.network, code: null });
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-labelledby="order-title"
      className="m-auto w-[min(520px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] overflow-y-auto p-0 rounded-[22px] border border-line bg-bg2 text-ink shadow-[0_40px_90px_-30px_rgba(0,0,0,.9)] backdrop:bg-[#03050F]/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-[clamp(18px,4vw,28px)]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 id="order-title" className="m-0 font-display font-bold text-[22px] leading-tight tracking-[-.02em]">
            {state.code ? O.doneTitle : O.title}
          </h2>
          <button type="button" onClick={onClose} aria-label={O.close} className="shrink-0 grid place-items-center size-9 rounded-full border border-line bg-transparent text-muted cursor-pointer hover:text-ink hover:border-accent">✕</button>
        </div>

        <div className="mb-5 px-4 py-3 rounded-2xl border border-line bg-bg/60 text-[13.5px] font-semibold">
          <div className="text-ink">{order.title}</div>
          <div className="text-muted">{order.summary}</div>
          <div className="mt-1 text-accent font-display font-bold text-lg">
            {formatPrice(total)} {O.sum} <span className="text-muted text-[12px] font-body font-semibold">{O.deliveryExtra}</span>
          </div>
        </div>

        {state.code ? (
          <div aria-live="polite">
            <p className="m-0 mb-2 text-[15px] font-semibold">{O.doneText(state.code)}</p>
            <p className="m-0 mb-5 text-[13.5px] text-muted font-medium">{O.doneHint}</p>
            <button type="button" onClick={onClose} className={`${btnAccent} w-full`}>{O.ok}</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate={false} className="grid gap-3.5">
            <div>
              <span className={label}>{O.size}</span>
              <div className="grid grid-cols-6 gap-1.5 max-[420px]:grid-cols-3" role="group" aria-label={O.size}>
                {order.sizes.map((s) => (
                  <button key={s.size} type="button" disabled={!s.available} aria-pressed={s.size === picked}
                    onClick={() => order.onSize(s.size)}
                    className="flex flex-col items-center gap-0.5 py-2 rounded-xl border border-line bg-bg/70 font-display font-semibold text-[13px] text-ink cursor-pointer transition-colors aria-pressed:border-accent aria-pressed:text-accent aria-pressed:bg-accent/12 disabled:opacity-45 disabled:cursor-not-allowed disabled:line-through">
                    {s.size}
                    {!s.available && <span className="no-underline text-[9.5px] font-body font-bold text-[#FF8A8A]">{O.out}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="o-name" className={label}>{O.name}</label>
              <input id="o-name" required minLength={2} maxLength={60} autoComplete="name" value={form.name} onChange={set("name")} className={input} />
            </div>
            <div>
              <label htmlFor="o-phone" className={label}>{O.phone}</label>
              <input id="o-phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67" value={form.phone} onChange={set("phone")} className={input} />
            </div>
            <div>
              <label htmlFor="o-region" className={label}>{O.region}</label>
              <select id="o-region" value={form.region} onChange={set("region")} className={input}>
                {REGIONS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="o-address" className={label}>{O.address}</label>
              <textarea id="o-address" required minLength={5} maxLength={300} rows={2} autoComplete="street-address" placeholder={O.addressPh} value={form.address} onChange={set("address")} className={`${input} resize-y`} />
            </div>
            <div>
              <label htmlFor="o-comment" className={label}>{O.comment}</label>
              <input id="o-comment" maxLength={300} value={form.comment} onChange={set("comment")} className={input} />
            </div>
            {/* botlar uchun tuzoq: odam ko'rmaydi */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set("website")} className="absolute -left-[9999px] w-px h-px opacity-0" />
            {state.error && <p role="alert" className="m-0 text-[13.5px] font-semibold text-[#FF8A8A]">{state.error}</p>}
            <p className="m-0 text-[12px] text-muted font-medium">{O.consent} <a href={pagePath(lang, "offer")} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">{t.offer.link}</a></p>
            <div className="flex flex-wrap gap-2.5">
              <button type="submit" disabled={state.busy} className={`${btnAccent} flex-1 min-w-[180px] disabled:opacity-60`}>{state.busy ? O.sending : O.submit}</button>
              <a href={TELEGRAM} target="_blank" rel="noopener noreferrer" className={`${btnQuiet} flex-1 min-w-[140px] justify-center`}>Telegram</a>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
