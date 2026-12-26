import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createHash } from 'node:crypto';
import { getDB } from '@/src/lib/d1';
import { boldJSON, getBoldEnvironment } from '@/src/lib/bold';
import { checkAporte, esRefDeAporte } from '@/src/lib/aportes';
import { origenSano } from '@/src/lib/opsroom';
import { sesionSana } from '@/src/lib/medicion';
import { errorJSON, isAllowedOrigin, withinRateLimit } from '@/src/lib/form-guard';

export const prerender = false;

/**
 * Aportes voluntarios («Invítanos un té», /donar).
 *
 * POST: valida el aporte, lo guarda `pending` en `donations` y devuelve lo que el
 * navegador necesita para abrir Bold. El monto lo elige la persona; el servidor lo
 * valida y lo firma, y el webhook lo compara con el guardado antes de darlo por pagado.
 * Errores con `code`: forbidden_origin · rate_limited · invalid_request · payment_unavailable ·
 * missing_name · invalid_email · invalid_amount · amount_too_low · amount_too_high · server_error
 *
 * GET ?ref=aporte-…: estado guardado en D1 (solo lectura), para la página de gracias.
 */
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
  // Señuelo: un robot que llena el campo oculto recibe un error genérico y no crea nada.
  if (typeof body.website === 'string' && body.website.trim()) return errorJSON('invalid_request', 'Invalid request', 400);

  const checked = checkAporte(body);
  if (!checked.ok) return errorJSON(checked.code, 'Invalid contribution', 400);
  const { amount, nombre, email, locale } = checked.value;

  // Referencia opaca, única y menor al límite de 60 caracteres de Bold.
  const orderId = `aporte-${crypto.randomUUID()}`;
  const integritySignature = createHash('sha256').update(`${orderId}${amount}COP${boldSecretKey}`).digest('hex');

  try {
    await getDB(env).prepare(
      `INSERT INTO donations (bold_order_id, amount, currency, status, donor_name, donor_email, locale, origen, sesion_umami)
       VALUES (?, ?, 'COP', 'pending', ?, ?, ?, ?, ?)`,
    ).bind(orderId, amount, nombre, email, locale, origenSano(body.origen) || null, sesionSana(body.sesion)).run();
  } catch {
    console.error('[aportes] Could not store the contribution');
    return errorJSON('server_error', 'Failed to create contribution', 500);
  }

  // Dominio público fijo, igual que el checkout de reservas.
  const redirectionUrl = `https://varsana.com${locale === 'en' ? '/en' : ''}/donar/gracias`;
  return boldJSON({
    orderId,
    amount,
    currency: 'COP',
    integritySignature,
    apiKey: boldApiKey,
    description: locale === 'en' ? 'Voluntary contribution to Varsana' : 'Aporte voluntario a Varsana',
    redirectionUrl,
  });
};

export const GET: APIRoute = async ({ request }) => {
  const ref = new URL(request.url).searchParams.get('ref');
  if (!esRefDeAporte(ref)) return boldJSON({ status: 'not_found' });
  try {
    const row = await getDB(env)
      .prepare('SELECT status FROM donations WHERE bold_order_id = ?')
      .bind(ref)
      .first<{ status: string }>();
    return boldJSON({ status: row?.status ?? 'not_found' });
  } catch {
    console.error('[aportes] Status lookup failed');
    return boldJSON({ error: 'Internal error' }, 500);
  }
};
