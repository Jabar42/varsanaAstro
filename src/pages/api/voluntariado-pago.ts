import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createHash } from 'node:crypto';
import { getDB } from '@/src/lib/d1';
import { boldJSON, getBoldEnvironment } from '@/src/lib/bold';
import { sesionSana } from '@/src/lib/medicion';
import { errorJSON, isAllowedOrigin, todayInBogota, withinRateLimit } from '@/src/lib/form-guard';
import { esRefDePagoVoluntariado, esTokenDePago, estadoDePago } from '@/src/lib/voluntariado-pago';

export const prerender = false;

/**
 * Pago del aporte de manutención del voluntariado (/pago/voluntariado?t=<enlace>).
 *
 * POST { token }: abre un intento de pago. El monto no viene del navegador: es el `aporte` que el
 * formulario calculó y quedó en la postulación. Guarda el intento `pending` en `volunteer_payments`
 * y devuelve lo que el navegador necesita para abrir Bold. El webhook compara el monto antes de darlo por pagado.
 * Errores con `code`: forbidden_origin · rate_limited · invalid_request · payment_unavailable ·
 * not_found · already_paid · closed · server_error
 *
 * GET ?t=<enlace>: `{ status: 'paid' | 'pending' | 'closed' | 'not_found' }`. Lo consulta el flujo
 * «Voluntariado del sitio» de Opsroom antes de mandar el recordatorio de pago (solo lo manda con `pending`).
 * GET ?ref=voluntariado-…: estado de un intento, para la página de resultado.
 */
interface Postulacion {
  id: number;
  salida: string;
  aporte: number | null;
  pago_estado: string | null;
}

const buscar = (token: string) => getDB(env).prepare(
  `SELECT id, salida, aporte, pago_estado FROM volunteer_applications WHERE pago_token = ?`,
).bind(token).first<Postulacion>();

export const POST: APIRoute = async ({ request }) => {
  if (!isAllowedOrigin(request)) return errorJSON('forbidden_origin', 'Origin not allowed', 403);
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return errorJSON('invalid_request', 'Expected application/json', 415);
  }
  if (!(await withinRateLimit('CHECKOUT_LIMITER', request))) {
    return errorJSON('rate_limited', 'Too many attempts', 429);
  }

  const boldApiKey = env.BOLD_API_KEY as string | undefined;
  const boldSecretKey = env.BOLD_SECRET_KEY as string | undefined;
  let validEnvironment = true;
  try { getBoldEnvironment(env); } catch { validEnvironment = false; }
  if (!boldApiKey?.trim() || !boldSecretKey?.trim() || !validEnvironment) {
    console.error('Bold credentials or BOLD_ENVIRONMENT are not configured correctly');
    return errorJSON('payment_unavailable', 'Server configuration error', 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid body');
  } catch {
    return errorJSON('invalid_request', 'Invalid JSON body', 400);
  }
  if (!esTokenDePago(body.token)) return errorJSON('not_found', 'Unknown payment link', 404);

  let p: Postulacion | null;
  try {
    p = await buscar(body.token);
  } catch {
    console.error('[voluntariado-pago] Lookup failed');
    return errorJSON('server_error', 'Failed to open the payment', 500);
  }
  if (!p || !Number.isSafeInteger(p.aporte) || (p.aporte as number) <= 0) return errorJSON('not_found', 'Unknown payment link', 404);
  const estado = estadoDePago(p, todayInBogota());
  if (estado === 'paid') return errorJSON('already_paid', 'Already paid', 409);
  if (estado === 'closed') return errorJSON('closed', 'The stay is over', 409);
  const amount = p.aporte as number;

  // Referencia opaca, única por intento y menor al límite de 60 caracteres de Bold.
  const orderId = `voluntariado-${crypto.randomUUID()}`;
  const integritySignature = createHash('sha256').update(`${orderId}${amount}COP${boldSecretKey}`).digest('hex');
  try {
    await getDB(env).prepare(
      `INSERT INTO volunteer_payments (bold_order_id, application_id, amount, currency, status, sesion_umami)
       VALUES (?, ?, ?, 'COP', 'pending', ?)`,
    ).bind(orderId, p.id, amount, sesionSana(body.sesion)).run();
  } catch {
    console.error('[voluntariado-pago] Could not store the payment attempt');
    return errorJSON('server_error', 'Failed to open the payment', 500);
  }

  // El idioma del retorno es el de la página desde la que paga. Dominio público fijo, igual que el checkout.
  const en = body.locale === 'en';
  return boldJSON({
    orderId,
    amount,
    currency: 'COP',
    integritySignature,
    apiKey: boldApiKey,
    description: en ? 'Varsana volunteer program: maintenance contribution' : 'Voluntariado Varsana: aporte de manutención',
    redirectionUrl: `https://varsana.com${en ? '/en' : ''}/pago/voluntariado/resultado`,
  });
};

export const GET: APIRoute = async ({ request }) => {
  const q = new URL(request.url).searchParams;
  const token = q.get('t');
  const ref = q.get('ref');
  try {
    if (esTokenDePago(token)) {
      const p = await buscar(token);
      return boldJSON({ status: p ? estadoDePago(p, todayInBogota()) : 'not_found' });
    }
    if (esRefDePagoVoluntariado(ref)) {
      const row = await getDB(env)
        .prepare('SELECT status FROM volunteer_payments WHERE bold_order_id = ?')
        .bind(ref)
        .first<{ status: string }>();
      return boldJSON({ status: row?.status ?? 'not_found' });
    }
    return boldJSON({ status: 'not_found' });
  } catch {
    console.error('[voluntariado-pago] Status lookup failed');
    return boldJSON({ error: 'Internal error' }, 500);
  }
};
