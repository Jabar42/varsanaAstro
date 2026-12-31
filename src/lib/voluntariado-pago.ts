/**
 * Pago del aporte de manutención del voluntariado. Sin dependencias del Worker:
 * lo usan igual el endpoint, la página de pago, los textos de los correos y las pruebas.
 *
 * Regla de Varsana (31-dic-2026): la aceptación lleva un enlace de pago y el cupo solo se
 * asegura con el pago del 100 % del aporte antes de llegar.
 *
 * - Cada postulación guardada tiene un enlace propio (`pago_token`, opaco) que abre
 *   /pago/voluntariado. El monto es el que calculó el formulario (`aporte`): la persona no lo elige.
 * - Cada intento de pago es una fila de `volunteer_payments` con su referencia de Bold
 *   `voluntariado-<UUID>`. Solo el webhook autenticado de Bold lo da por pagado.
 * - El aporte es por persona: quien viene acompañado no paga por los demás; cada uno se postula.
 */

/** Referencia opaca de un intento de pago en Bold: `voluntariado-<UUID>`. */
export const REF_PAGO_VOLUNTARIADO = /^voluntariado-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const esRefDePagoVoluntariado = (ref: unknown): ref is string => typeof ref === 'string' && REF_PAGO_VOLUNTARIADO.test(ref);

/** El enlace de pago de una postulación: 32 hexadecimales al azar. */
export const TOKEN_DE_PAGO = /^[0-9a-f]{32}$/;
export const esTokenDePago = (t: unknown): t is string => typeof t === 'string' && TOKEN_DE_PAGO.test(t);
export const nuevoTokenDePago = (): string => crypto.randomUUID().replace(/-/g, '');

const SITIO = 'https://varsana.com';
/** La página donde la persona paga, en su idioma. */
export const urlDePago = (token: string, locale: 'es' | 'en'): string => `${SITIO}${locale === 'en' ? '/en' : ''}/pago/voluntariado?t=${token}`;
/** Lo que consulta el flujo de Opsroom antes de recordar el pago: `{ status: 'paid' | 'pending' | … }`. */
export const urlDeEstadoDePago = (token: string): string => `${SITIO}/api/voluntariado-pago?t=${token}`;

const HORA = 3600_000;
const BOGOTA = -5 * HORA; // UTC−5 todo el año
/** Las 8:00 a. m. de Colombia de una fecha AAAA-MM-DD (la hora en que abre el ingreso). */
const ochoDeLaManana = (fecha: string): number => Date.parse(`${fecha}T08:00:00Z`) - BOGOTA;

/** Con menos de estas horas para el ingreso, la aceptación no espera las 12 horas. */
export const HORAS_DE_LLEGADA_PRONTA = 48;
/** Quien llega pronto necesita el enlace de pago ya: si no, lo recibiría después de llegar. */
export function llegaPronto(llegada: string, ahora: Date): boolean {
  const ingreso = ochoDeLaManana(llegada);
  return Number.isFinite(ingreso) && ingreso - ahora.getTime() < HORAS_DE_LLEGADA_PRONTA * HORA;
}

/** Cuántos días antes de la llegada sale el recordatorio de pago. */
export const DIAS_DEL_RECORDATORIO = 3;
/**
 * Cuándo recordar el pago: a las 8:00 a. m. de Colombia, tres días antes de llegar. `null` si para
 * entonces no ha pasado un día desde la aceptación (el correo con el enlace acaba de llegar).
 */
export function recordatorioHasta(llegada: string, aceptacionISO: string): string | null {
  const t = ochoDeLaManana(llegada) - DIAS_DEL_RECORDATORIO * 24 * HORA;
  const aceptacion = Date.parse(aceptacionISO);
  if (!Number.isFinite(t) || !Number.isFinite(aceptacion) || t < aceptacion + 24 * HORA) return null;
  return new Date(t).toISOString();
}

/** Con menos de estas horas entre la aceptación y la víspera, el correo de la víspera no sale: serían dos seguidos. */
export const HORAS_ANTES_DE_LA_VISPERA = 12;
/**
 * Cuándo escribir la víspera: a las 8:00 a. m. de Colombia del día anterior a la llegada. `null` si para entonces
 * no han pasado 12 horas desde la aceptación (quien llega hoy o mañana ya tiene todo en ese correo).
 */
export function visperaHasta(llegada: string, aceptacionISO: string): string | null {
  const t = ochoDeLaManana(llegada) - 24 * HORA;
  const aceptacion = Date.parse(aceptacionISO);
  if (!Number.isFinite(t) || !Number.isFinite(aceptacion) || t < aceptacion + HORAS_ANTES_DE_LA_VISPERA * HORA) return null;
  return new Date(t).toISOString();
}

/**
 * Qué puede hacer hoy la persona con su enlace:
 * `paid` ya pagó · `pending` puede pagar · `closed` no se cobra por aquí: la estancia ya terminó, o la
 * persona envió después otra postulación (`replaced`) y la vigente es esa.
 */
export const POSTULACION_REEMPLAZADA = 'replaced';
export type EstadoDePago = 'paid' | 'pending' | 'closed';
export function estadoDePago(p: { pago_estado: string | null; salida: string }, hoy: string): EstadoDePago {
  if (p.pago_estado === 'paid') return 'paid';
  if (p.pago_estado === POSTULACION_REEMPLAZADA) return 'closed';
  return p.salida < hoy ? 'closed' : 'pending';
}
