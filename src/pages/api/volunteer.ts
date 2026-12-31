/**
 * POST /api/volunteer — postulación al voluntariado desde /voluntariado/postular (ES/EN).
 *
 * Guarda en D1 (`volunteer_applications`), avisa por Telegram, crea en Opsroom
 * Varsana la tarea y el lead (flujo «Voluntariado del sitio») y manda a quien se
 * postuló un acuse de recibo en su idioma. Solo desde el propio sitio (Origin),
 * con límite de envíos por IP y honeypot `website`. Cuerpo JSON; la validación es la misma que hace la página
 * (`checkApplication` de src/lib/volunteer.ts).
 *
 * Errores con `code` estable que la página traduce:
 * forbidden_origin · rate_limited · invalid_request · invalid_fields (con `fields`) · server_error
 *
 * Una postulación no se pierde si D1 falla: si Opsroom la recibió, se responde éxito.
 * Los datos de salud no van a Telegram: solo a D1 y a la tarea de Opsroom.
 *
 * Cada postulación guardada lleva su enlace de pago (`pago_token`, src/lib/voluntariado-pago.ts): va en la
 * aceptación que manda el flujo, porque el cupo solo se asegura con el pago del 100 % del aporte antes de llegar.
 * Si D1 falla no hay enlace: la aceptación lo dice y el aviso de Telegram pide cobrar a mano (no se crea tarea).
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { errorJSON, isAllowedOrigin, todayInBogota, withinRateLimit } from '@/src/lib/form-guard';
import { escapeHTML, sendTelegramMessage } from '@/src/lib/telegram';
import { acuseDe, buildVolunteerTask, origenSano, postToOpsroomFlow } from '@/src/lib/opsroom';
import { sendAcknowledgementEmail } from '@/src/lib/email';
import { aceptacionDeVoluntariado, recordatorioDePagoDeVoluntariado, bienvenidaDeVoluntariado, ultimoAvisoDePagoDeVoluntariado } from '@/src/emails/textos-para-opsroom';
import { nuevoTokenDePago, urlDeEstadoDePago, urlDePago, POSTULACION_REEMPLAZADA } from '@/src/lib/voluntariado-pago';
import {
  FLEXIBILIDAD, areaLines, checkApplication, companyLine, copCOP, formatStay, languagesLine,
  type VolunteerApplication,
} from '@/src/lib/volunteer';

export const prerender = false;

const ok = () => new Response(JSON.stringify({ success: true, message: 'Postulación recibida' }), {
  status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

function telegramMessage(a: VolunteerApplication, locale: string, guardado: boolean, llegaHoy: boolean): string {
  const digits = a.telefono.replace(/\D/g, '');
  const lines = [
    ...(llegaHoy ? ['🚨 <b>URGENTE: llega HOY</b> — responder cuanto antes por WhatsApp.', ''] : []),
    `🌱 <b>Nueva postulación de voluntariado</b>${locale === 'en' ? ' (EN)' : ''}`,
    '',
    `<b>${escapeHTML(a.nombre)}</b> · ${a.edad} años · ${escapeHTML(a.pais)}`,
    `📅 ${formatStay(a.llegada, a.salida)} · <b>${a.noches} noche${a.noches === 1 ? '' : 's'}</b> · ${FLEXIBILIDAD[a.flexibilidad]}`,
    `👥 ${escapeHTML(companyLine(a))}`,
    `💬 ${digits.length >= 7 ? `<a href="https://wa.me/${digits}">${escapeHTML(a.telefono)}</a>` : escapeHTML(a.telefono)} · ${escapeHTML(a.email)}`,
    `🗣 ${escapeHTML(languagesLine(a))}`,
    `🧰 ${escapeHTML(areaLines(a).join(' · '))}`,
    a.experiencia === 'si' ? '🏡 Con experiencia en ecoaldeas o voluntariados' : '',
    `💰 Aporte: ${copCOP(a.aporteEstimado)} · el cupo se asegura con el pago antes de llegar`,
    '',
    `<i>${escapeHTML(a.motivacion.slice(0, 600))}${a.motivacion.length > 600 ? '…' : ''}</i>`,
    a.salud ? '\n⚕️ Indicó información de salud o alimentación (ver la tarea en Opsroom).' : '',
    guardado ? '' : '\n⚠️ No se guardó en la base de datos: la ficha de Opsroom es la copia. No tiene enlace de pago: hay que cobrarle el aporte a mano.',
  ];
  return lines.filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');
}

export const POST: APIRoute = async ({ request }) => {
  if (!isAllowedOrigin(request)) return errorJSON('forbidden_origin', 'Origen no permitido', 403);
  if (!(await withinRateLimit('VOLUNTEER_LIMITER', request))) {
    return errorJSON('rate_limited', 'Demasiados envíos seguidos', 429);
  }
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return errorJSON('invalid_request', 'Se esperaba JSON', 415);
  }

  let raw: Record<string, unknown>;
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('not an object');
    raw = body as Record<string, unknown>;
  } catch {
    return errorJSON('invalid_request', 'Formulario inválido', 400);
  }

  // Honeypot: oculto para personas; si llega lleno es un bot. Éxito falso para no dar pistas.
  if (String(raw.website ?? '').trim()) return ok();

  const hoy = todayInBogota();
  const { data, errors } = checkApplication(raw, hoy);
  const llegaHoy = data.llegada === hoy;
  if (Object.keys(errors).length) {
    return errorJSON('invalid_fields', 'Hay campos por corregir', 400, { fields: errors });
  }
  const locale = raw.locale === 'en' ? 'en' : 'es';

  let id: number | null = null;
  const token = nuevoTokenDePago();
  try {
    const res = await env.DB.prepare(
      `INSERT INTO volunteer_applications
        (nombre, email, telefono, pais, edad, llegada, salida, noches, flexibilidad, areas, datos, locale, created_at, pago_token, aporte)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      data.nombre, data.email, data.telefono, data.pais, data.edad, data.llegada, data.salida, data.noches,
      data.flexibilidad, data.areas.map((a) => a.id).join(','), JSON.stringify(data), locale, new Date().toISOString(),
      token, data.aporteEstimado,
    ).run();
    id = Number(res?.meta?.last_row_id ?? 0) || null;
  } catch {
    console.error('[volunteer] D1 insert failed');
  }
  // Quien se postula otra vez (cambió de fechas) deja de recibir los correos y el cobro de la postulación anterior:
  // sus enlaces sin pagar se cierran y el flujo, al preguntar, ya no escribe. Mismo correo y mismo nombre: dos
  // personas que comparten correo (una pareja) no se cierran entre sí. Lo ya pagado no se toca.
  if (id !== null) {
    try {
      await env.DB.prepare(
        `UPDATE volunteer_applications SET pago_estado = '${POSTULACION_REEMPLAZADA}'
         WHERE id <> ? AND pago_estado IS NULL AND salida >= ?
           AND lower(trim(email)) = lower(trim(?)) AND lower(trim(nombre)) = lower(trim(?))`,
      ).bind(id, hoy, data.email, data.nombre).run();
    } catch {
      console.error('[volunteer] Closing earlier applications failed');
    }
  }
  const guardado = id !== null;
  // El enlace solo sirve si la postulación quedó guardada: la página de pago la busca en D1.
  const pagoUrl = guardado ? urlDePago(token, locale) : undefined;

  const [, opsroom] = await Promise.allSettled([
    sendTelegramMessage(telegramMessage(data, locale, guardado, llegaHoy)),
    // El acuse sale antes del aviso a Opsroom para que la nota del lead diga si salió.
    // Un acuse que no sale no invalida la postulación: el equipo igual la tiene.
    acuseDe(sendAcknowledgementEmail(data.email, {
      kind: 'voluntariado', locale, nombre: data.nombre,
      llegada: data.llegada, salida: data.salida, noches: data.noches, llegaHoy,
    }, id)).then((acuse) => postToOpsroomFlow('VOLUNTARIADO', buildVolunteerTask(data, {
      locale, id, llegaHoy, origen: origenSano(raw.origen), acuse,
      aceptacion: aceptacionDeVoluntariado({
        nombre: data.nombre, locale, llegada: data.llegada, salida: data.salida, noches: data.noches,
        aporteEstimado: data.aporteEstimado, pagoUrl, acompanado: data.compania !== 'solo',
      }),
      ...(pagoUrl ? {
        pago: { url: pagoUrl, estadoUrl: urlDeEstadoDePago(token) },
        recordatorio: recordatorioDePagoDeVoluntariado({ nombre: data.nombre, locale, llegada: data.llegada, aporteEstimado: data.aporteEstimado, pagoUrl }),
        vispera: {
          bienvenida: bienvenidaDeVoluntariado({ nombre: data.nombre, locale, llegada: data.llegada }),
          ultimoAviso: ultimoAvisoDePagoDeVoluntariado({ nombre: data.nombre, locale, llegada: data.llegada, aporteEstimado: data.aporteEstimado, pagoUrl }),
        },
      } : {}),
    }))),
  ]);
  const enOpsroom = opsroom.status === 'fulfilled' && opsroom.value === true;

  // sendTelegramMessage no informa éxito: si D1 falló, solo Opsroom confirma que la postulación no se perdió.
  if (!guardado && !enOpsroom) return errorJSON('server_error', 'No pudimos enviar tu postulación', 500);
  return ok();
};
