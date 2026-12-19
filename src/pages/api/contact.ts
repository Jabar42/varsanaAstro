/**
 * POST /api/contact — formulario de /contacto (ES/EN).
 *
 * Guarda en D1 (`contacts`), avisa por Telegram y lo pasa a Opsroom Varsana (flujo
 * «Contactos del sitio»): lead con su mensaje como nota y respuesta de Ananda por correo
 * desde contacto@varsana.com (o el acuse, si ella no puede). Si Opsroom no lo recibe,
 * el sitio manda el acuse. Solo desde el propio sitio
 * (Origin), con límite de envíos por IP y honeypot `website`.
 *
 * Los errores llevan un `code` estable que la página traduce:
 * forbidden_origin · rate_limited · missing_fields · invalid_email · too_long · server_error
 *
 * Un mensaje no se pierde si D1 falla: se intenta igual Telegram y Opsroom y,
 * si alguno lo recibió, se responde éxito.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { EMAIL_RE, LIMITS, errorJSON, isAllowedOrigin, withinRateLimit } from '@/src/lib/form-guard';
import { escapeHTML, sendTelegramMessage } from '@/src/lib/telegram';
import { acuseDe, buildContactTask, origenSano, postToOpsroomFlow } from '@/src/lib/opsroom';
import { sendAcknowledgementEmail } from '@/src/lib/email';
import { acuseDeContactoEnTexto, asuntoDeRespuesta } from '@/src/emails/textos-para-opsroom';

export const prerender = false;

const ok = () => new Response(JSON.stringify({ success: true, message: 'Mensaje recibido' }), {
  status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

export const POST: APIRoute = async ({ request }) => {
  if (!isAllowedOrigin(request)) return errorJSON('forbidden_origin', 'Origen no permitido', 403);
  if (!(await withinRateLimit('CONTACT_LIMITER', request))) {
    return errorJSON('rate_limited', 'Demasiados mensajes seguidos', 429);
  }

  let fields: Record<string, string> = {};
  try {
    if ((request.headers.get('content-type') || '').includes('application/json')) {
      const body = await request.json() as Record<string, unknown>;
      fields = Object.fromEntries(Object.entries(body ?? {}).map(([k, v]) => [k, String(v ?? '')]));
    } else {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) if (typeof v === 'string') fields[k] = v;
    }
  } catch {
    return errorJSON('missing_fields', 'Formulario inválido', 400);
  }

  // Honeypot: oculto para personas; si llega lleno es un bot. Éxito falso para no dar pistas.
  if ((fields.website ?? '').trim()) return ok();

  const nombre = (fields.nombre ?? '').trim();
  const email = (fields.email ?? '').trim();
  const mensaje = (fields.mensaje ?? '').trim();
  const locale = fields.locale === 'en' ? 'en' : 'es';
  const pagina = (fields.pagina ?? '').slice(0, 200);
  const origen = origenSano(fields.origen);

  if (!nombre || !email || !mensaje) return errorJSON('missing_fields', 'Nombre, correo y mensaje son obligatorios', 400);
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) return errorJSON('invalid_email', 'Correo inválido', 400);
  if (nombre.length > LIMITS.name || mensaje.length > LIMITS.message) return errorJSON('too_long', 'Texto demasiado largo', 400);

  const creado = new Date().toISOString();
  let guardado = false;
  let id: number | null = null;
  try {
    const res = await env.DB.prepare('INSERT INTO contacts (nombre, email, mensaje, created_at) VALUES (?, ?, ?, ?)')
      .bind(nombre, email, mensaje, creado).run();
    guardado = true;
    id = Number(res?.meta?.last_row_id ?? 0) || null;
  } catch {
    console.error('[contact] D1 insert failed');
  }

  const aviso = [
    `📬 <b>Nuevo contacto — Varsana</b>${locale === 'en' ? ' (EN)' : ''}`,
    '',
    `<b>Nombre:</b> ${escapeHTML(nombre)}`,
    `<b>Correo:</b> ${escapeHTML(email)}`,
    '',
    `<i>${escapeHTML(mensaje.slice(0, 600))}</i>`,
    guardado ? '' : '\n⚠️ No se guardó en la base de datos: este aviso es la única copia.',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');

  // La respuesta la da Ananda desde Opsroom (flujo «Contactos del sitio»), por correo desde contacto@varsana.com, y
  // si ella no puede, el flujo manda el acuse. Solo si Opsroom no recibió el mensaje, el sitio manda el acuse: que
  // nadie se quede sin saber que lo recibimos.
  const [, opsroom] = await Promise.allSettled([
    sendTelegramMessage(aviso),
    postToOpsroomFlow('CONTACTOS', buildContactTask({
      nombre, email, mensaje, locale, pagina, origen,
      correos: { asuntoRespuesta: asuntoDeRespuesta(locale), acuse: acuseDeContactoEnTexto(nombre, locale) },
    })),
  ]);
  const enOpsroom = opsroom.status === 'fulfilled' && opsroom.value === true;
  if (!enOpsroom) await acuseDe(sendAcknowledgementEmail(email, { kind: 'contacto', locale, nombre }, id));

  // sendTelegramMessage no informa éxito: si D1 falló, solo Opsroom confirma que el mensaje no se perdió.
  if (!guardado && !enOpsroom) return errorJSON('server_error', 'No pudimos enviar tu mensaje', 500);
  return ok();
};
