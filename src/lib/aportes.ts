/**
 * Aportes voluntarios («Invítanos un té», /donar). Sin dependencias del Worker:
 * lo usan igual la página, `POST /api/aportes` y las pruebas.
 *
 * - La unidad es un té (`TE` pesos). La página ofrece un selector de tés (− y +) o un monto libre.
 * - El monto lo elige la persona, pero el servidor lo valida y lo firma: Bold cobra
 *   exactamente ese valor y el webhook lo compara con el guardado en D1.
 * - Un aporte no reserva cupos ni tiene fecha: vive en la tabla `donations`, no en `orders`.
 * - Se dice «aporte», no «donación»: no se promete certificado ni beneficio tributario.
 */

/** La misma forma de correo que `form-guard.ts` (que no se importa aquí: depende del Worker). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lo que cuesta un té, en pesos. */
export const TE = 6000;
/** Línea que el checkout de reservas agrega a la orden cuando la persona suma un té. No ocupa cupo. */
export const LINEA_TE = 'Aporte voluntario · 1 té';
/** Cuántos tés ofrece la página como opciones rápidas. */
/** Selector de /donar: empieza en `TES_INICIAL` y va de 1 a `TES_MAX`. Para más, el monto libre. */
export const TES_INICIAL = 3;
export const TES_MAX = 50;
/** Mínimo y máximo de un aporte en pesos (límites de Bold para tarjeta y PSE). */
export const APORTE_MIN = 1000;
export const APORTE_MAX = 5_000_000;
/** Desde este monto el equipo recibe una tarea para agradecer en persona. */
export const APORTE_ALTO = 500_000;

const LARGO = { nombre: 120, email: 254 } as const;

/** Referencia opaca de un aporte en Bold: `aporte-<UUID>`. */
export const REF_APORTE = /^aporte-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const esRefDeAporte = (ref: unknown): ref is string => typeof ref === 'string' && REF_APORTE.test(ref);

export type AporteCode = 'invalid_request' | 'missing_name' | 'invalid_email' | 'invalid_amount' | 'amount_too_low' | 'amount_too_high';

export interface Aporte {
  amount: number;
  nombre: string;
  email: string;
  locale: 'es' | 'en';
}

/** Cuántos tés enteros son un monto, o null si no es un múltiplo exacto. */
export function tesDe(amount: number): number | null {
  return Number.isSafeInteger(amount) && amount > 0 && amount % TE === 0 ? amount / TE : null;
}

/** «$12.000» */
export const pesos = (n: number) => '$' + n.toLocaleString('es-CO');

/** «3 tés ($12.000 COP)» o «$15.000 COP», para avisos internos. */
export function resumenAporte(amount: number): string {
  const tes = tesDe(amount);
  return tes ? `${tes} té${tes === 1 ? '' : 's'} (${pesos(amount)} COP)` : `${pesos(amount)} COP`;
}

/** Valida lo que manda el formulario. El monto debe ser un entero de pesos: nunca se redondea en silencio. */
export function checkAporte(body: unknown): { ok: true; value: Aporte } | { ok: false; code: AporteCode } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, code: 'invalid_request' };
  const b = body as Record<string, unknown>;
  const nombre = typeof b.nombre === 'string' ? b.nombre.replace(/\s+/g, ' ').trim() : '';
  if (!nombre || nombre.length > LARGO.nombre) return { ok: false, code: 'missing_name' };
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (!EMAIL_RE.test(email) || email.length > LARGO.email) return { ok: false, code: 'invalid_email' };
  const amount = b.amount;
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount)) return { ok: false, code: 'invalid_amount' };
  if (amount < APORTE_MIN) return { ok: false, code: 'amount_too_low' };
  if (amount > APORTE_MAX) return { ok: false, code: 'amount_too_high' };
  return { ok: true, value: { amount, nombre, email, locale: b.locale === 'en' ? 'en' : 'es' } };
}
