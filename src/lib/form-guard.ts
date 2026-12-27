/**
 * Defensas y validaciones compartidas por los formularios públicos
 * (contacto, voluntariado, solicitudes de cambio y reserva/pago).
 *
 * - Origen: solo se aceptan envíos hechos desde el propio sitio. Un POST sin
 *   cabecera Origin (curl, bots) o desde otro dominio se rechaza.
 * - Límite de envíos: Workers Rate Limiting (bindings `*_LIMITER` en
 *   wrangler.jsonc), por huella de IP. Sin binding (desarrollo local) no limita.
 * - Validación: correo, largos y fechas en hora de Colombia, iguales en el
 *   navegador y en el servidor.
 */
import { env } from 'cloudflare:workers';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const LIMITS = { name: 120, email: 254, message: 2000, phone: 40 } as const;

const ALLOWED_HOSTS = new Set(['varsana.com', 'www.varsana.com', 'varsana-co.iaforchange.workers.dev']);

/** ¿El envío viene de una página del sitio? (localhost se admite para desarrollo). */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const { hostname, protocol } = new URL(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    return protocol === 'https:' && ALLOWED_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

export type LimiterName = 'CONTACT_LIMITER' | 'CHECKOUT_LIMITER' | 'CHANGE_REQUEST_LIMITER' | 'VOLUNTEER_LIMITER' | 'API_LIMITER';

/** true si el envío está dentro del límite. Nunca lanza: si el limitador falla, deja pasar. */
export async function withinRateLimit(name: LimiterName, request: Request): Promise<boolean> {
  const limiter = (env as unknown as Record<string, { limit(o: { key: string }): Promise<{ success: boolean }> } | undefined>)[name];
  if (!limiter) return true;
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'sin-ip';
  try {
    const { success } = await limiter.limit({ key: await ipKey(ip) });
    return success;
  } catch {
    return true;
  }
}

async function ipKey(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`varsana-form:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Fecha de hoy en Colombia (America/Bogota, UTC-5, sin horario de verano) como YYYY-MM-DD. */
export function todayInBogota(now = Date.now()): string {
  return new Date(now - 5 * 3_600_000).toISOString().slice(0, 10);
}

/** YYYY-MM-DD sumando días a otra fecha YYYY-MM-DD. */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * YYYY-MM-DD que existe en el calendario (sin 30 de febrero ni 31 de abril) y con
 * un año de cuatro cifras plausible: «0026» es un año mal tecleado, no una fecha pasada.
 */
export function isCalendarDate(isoDate: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 2000) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** Respuesta JSON de error con código estable (la página lo traduce) y texto de respaldo. */
export function errorJSON(code: string, message: string, status: number, extra: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify({ success: false, error: message, code, message, ...extra }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
