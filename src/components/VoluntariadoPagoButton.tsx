import { useState } from "react";
import { loadBoldScript } from "@/src/components/BoldPaymentButton";

/**
 * Botón de /pago/voluntariado: abre Bold por el aporte de manutención de una postulación aceptada.
 * `POST /api/voluntariado-pago` toma el monto de la postulación (nunca del navegador) y lo firma.
 * El pago lo confirma el webhook: esta pantalla nunca da un aporte por pagado.
 */
export interface VoluntariadoPagoTexts {
  pay: string;
  opening: string;
  errors: Record<"rate_limited" | "payment_unavailable" | "already_paid" | "closed" | "not_found" | "generic", string>;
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

type Ventana = Window & {
  umami?: { getSession?: () => { cache?: string }; track?: (e: string, d?: Record<string, unknown>) => void };
};

export default function VoluntariadoPagoButton({ token, locale, nombre, monto, texts: tx }: {
  token: string; locale: "es" | "en"; nombre: string; monto: string; texts: VoluntariadoPagoTexts;
}) {
  const [error, setError] = useState("");
  const [abriendo, setAbriendo] = useState(false);
  const mensaje = (code: string) => tx.errors[code as keyof VoluntariadoPagoTexts["errors"]] ?? tx.errors.generic;

  async function pagar() {
    if (abriendo) return;
    setError("");
    setAbriendo(true);
    const w = window as Ventana;
    try {
      const res = await fetch("/api/voluntariado-pago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, locale, sesion: w.umami?.getSession?.()?.cache ?? "" }),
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
        customerData: JSON.stringify({ fullName: nombre }),
      }).open();
      try {
        w.umami?.track?.("voluntariado-pago-iniciado", { monto: payload.amount });
      } catch {
        /* la medición nunca bloquea el pago */
      }
    } catch {
      setError(tx.errors.payment_unavailable);
    } finally {
      setAbriendo(false);
    }
  }

  return (
    <div data-no-grabar>
      <button type="button" onClick={pagar} disabled={abriendo} className="btn btn-lg btn-arrow w-full justify-center disabled:opacity-60">
        {abriendo ? tx.opening : tx.pay.replace("{monto}", monto)}
      </button>
      <p role="status" aria-live="polite" className="mt-3 min-h-0 text-sm font-bold text-rausch">{error}</p>
    </div>
  );
}
