import { useState, type SyntheticEvent } from "react";
import { loadBoldScript } from "@/src/components/BoldPaymentButton";
import { APORTE_MAX, APORTE_MIN, TE, TES_INICIAL, TES_MAX, checkAporte, pesos, type AporteCode } from "@/src/lib/aportes";

/**
 * Formulario de aportes de /donar: «Invítanos un té».
 * Selector de tés con − y +, o un monto libre. Pide solo nombre y correo.
 * `POST /api/aportes` guarda el aporte y firma el monto; luego se abre Bold.
 * El pago lo confirma el webhook: esta pantalla nunca da un aporte por recibido.
 */
export interface AporteTexts {
  legend: string;
  tea: string;
  teas: string;
  other: string;
  backToTeas: string;
  decrease: string;
  increase: string;
  amountLabel: string;
  amountHint: string;
  name: string;
  namePlaceholder: string;
  email: string;
  emailPlaceholder: string;
  submit: string;
  opening: string;
  note: string;
  honeypot: string;
  errors: Record<AporteCode | "rate_limited" | "payment_unavailable" | "generic", string>;
}

interface CheckoutPayload {
  orderId: string;
  amount: number;
  currency: string;
  integritySignature: string;
  apiKey: string;
  description: string;
  redirectionUrl: string;
}

const INPUT =
  "w-full rounded-2xl border border-near-black/15 px-4 py-3.5 bg-sacred-sand/60 text-near-black placeholder:text-secondary-gray focus:outline-none focus:border-forest-dark focus:ring-2 focus:ring-forest/30 transition-colors duration-300";
const PASO =
  "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-near-black/15 bg-lotus-white text-xl font-medium text-near-black transition-colors duration-300 hover:border-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 disabled:cursor-not-allowed disabled:opacity-30";
const ENLACE = "text-sm font-semibold text-rausch underline underline-offset-4";

type Ventana = Window & {
  varsanaAnalitica?: { origen?: () => string };
  umami?: { getSession?: () => { cache?: string }; track?: (e: string, d?: Record<string, unknown>) => void };
};

export default function AporteForm({ locale, texts: tx }: { locale: "es" | "en"; texts: AporteTexts }) {
  // null = «otro monto».
  const [tes, setTes] = useState<number | null>(TES_INICIAL);
  const mover = (d: number) => { setTes((n) => Math.min(TES_MAX, Math.max(1, (n ?? TES_INICIAL) + d))); setError(""); };
  const [libre, setLibre] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const amount = tes !== null ? tes * TE : Number(libre.replace(/\D/g, "")) || 0;
  const mensaje = (code: string) => tx.errors[code as keyof AporteTexts["errors"]] ?? tx.errors.generic;

  async function enviar(e: SyntheticEvent) {
    e.preventDefault();
    if (enviando) return;
    const datos = { amount, nombre, email, locale };
    const revisado = checkAporte(datos);
    if (!revisado.ok) {
      setError(mensaje(revisado.code));
      return;
    }
    setError("");
    setEnviando(true);
    const w = window as Ventana;
    try {
      const res = await fetch("/api/aportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...datos,
          website,
          origen: w.varsanaAnalitica?.origen?.() ?? "",
          sesion: w.umami?.getSession?.()?.cache ?? "",
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as Partial<CheckoutPayload> & { code?: string };
      if (!res.ok || !payload.orderId || !payload.integritySignature) {
        setError(mensaje(payload.code ?? "generic"));
        return;
      }
      await loadBoldScript();
      if (typeof window.BoldCheckout === "undefined") throw new Error("Bold unavailable");
      new window.BoldCheckout({
        orderId: payload.orderId,
        currency: payload.currency ?? "COP",
        amount: String(payload.amount),
        apiKey: payload.apiKey ?? "",
        integritySignature: payload.integritySignature,
        description: payload.description ?? "",
        redirectionUrl: payload.redirectionUrl ?? "",
        renderMode: "embedded",
        customerData: JSON.stringify({ email: revisado.value.email, fullName: revisado.value.nombre }),
      }).open();
      try {
        w.umami?.track?.("aporte-iniciado", { monto: payload.amount });
      } catch {
        /* la medición nunca bloquea el pago */
      }
    } catch {
      setError(tx.errors.payment_unavailable);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-10 max-w-xl space-y-6" data-no-grabar>
      <fieldset>
        <legend className="block text-sm font-semibold text-near-black mb-3">{tx.legend}</legend>
        {tes !== null ? (
          <>
            <div className="flex items-center gap-4 rounded-2xl border border-near-black/15 bg-sacred-sand/60 p-3">
              <button type="button" aria-label={tx.decrease} disabled={tes <= 1} onClick={() => mover(-1)} className={PASO}>−</button>
              <p className="flex-1 text-center" aria-live="polite">
                <span className="block font-bold font-display text-2xl text-near-black">{tes} {tes === 1 ? tx.tea : tx.teas}</span>
                <span className="block text-sm text-secondary-gray">{pesos(tes * TE)}</span>
              </p>
              <button type="button" aria-label={tx.increase} disabled={tes >= TES_MAX} onClick={() => mover(1)} className={PASO}>+</button>
            </div>
            <button type="button" onClick={() => { setTes(null); setError(""); }} className={`${ENLACE} mt-3`}>{tx.other}</button>
          </>
        ) : (
          <button type="button" onClick={() => { setTes(TES_INICIAL); setError(""); }} className={ENLACE}>{tx.backToTeas}</button>
        )}
      </fieldset>

      {tes === null && (
        <div className="space-y-2">
          <label htmlFor="aporte-monto" className="block text-sm font-semibold text-near-black">{tx.amountLabel}</label>
          <input
            id="aporte-monto"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={9}
            value={libre}
            onChange={(e) => setLibre(e.target.value.replace(/\D/g, ""))}
            placeholder="20000"
            aria-describedby="aporte-monto-ayuda aporte-msg"
            className={INPUT}
          />
          <p id="aporte-monto-ayuda" className="text-sm text-secondary-gray">
            {tx.amountHint.replace("{min}", pesos(APORTE_MIN)).replace("{max}", pesos(APORTE_MAX))}
          </p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="aporte-nombre" className="block text-sm font-semibold text-near-black">{tx.name}</label>
          <input
            id="aporte-nombre" name="name" type="text" required maxLength={120} autoComplete="name"
            value={nombre} onChange={(e) => setNombre(e.target.value)}
            placeholder={tx.namePlaceholder} aria-describedby="aporte-msg" className={INPUT}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="aporte-email" className="block text-sm font-semibold text-near-black">{tx.email}</label>
          <input
            id="aporte-email" name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder={tx.emailPlaceholder} aria-describedby="aporte-msg" className={INPUT}
          />
        </div>
      </div>

      {/* Señuelo para robots: fuera de la vista y del orden de tabulación. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="aporte-website">{tx.honeypot}</label>
        <input id="aporte-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <p id="aporte-msg" role="status" aria-live="polite" className="min-h-0 text-sm font-bold text-rausch">{error}</p>

      <button type="submit" disabled={enviando} className="btn btn-lg btn-arrow w-full sm:w-auto disabled:opacity-60">
        {enviando ? tx.opening : tx.submit.replace("{monto}", amount > 0 ? pesos(amount) : "").trim()}
      </button>

      <p className="text-sm text-secondary-gray leading-relaxed">{tx.note}</p>
    </form>
  );
}
