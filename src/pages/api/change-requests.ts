/**
 * API de solicitudes de cambio al sitio.
 *
 * POST  /api/change-requests   — público (formulario /solicitud-cambios).
 *        Acepta JSON o multipart/form-data (adjuntos en el campo `files`).
 *        Valida, guarda los adjuntos en R2, registra en D1, avisa al chat del
 *        equipo por Telegram y crea la tarea en Opsroom Varsana (flujo webhook). Rate limit: 5 solicitudes / 10 min por IP (hash).
 *        Honeypot `website`.
 *
 * GET   /api/change-requests?token=…&status=…&limit=…
 * PATCH /api/change-requests   { token, id, status }
 *        Lectura y cambio de estado, protegidos por el secret
 *        CHANGE_REQUESTS_TOKEN. Sin ese secret configurado, responden 404
 *        (no se expone el listado por accidente).
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import {
  ATTACHMENTS,
  STATUSES,
  buildChangeRequestMessage,
  buildOpsroomTask,
  countRecentByIp,
  hashIp,
  insertChangeRequest,
  nextCode,
  storeAttachments,
  validate,
  type Attachment,
  type ChangeRequestStatus,
} from '@/src/lib/change-requests';
import { postToOpsroomFlow } from '@/src/lib/opsroom';
import { sendTelegramMessage } from '@/src/lib/telegram';
import { errorJSON, isAllowedOrigin, withinRateLimit } from '@/src/lib/form-guard';
import { timingSafeEqual } from 'node:crypto';

export const prerender = false;

const RATE_LIMIT = { max: 5, minutes: 10 };

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

interface ParsedBody {
  fields: Record<string, unknown>;
  files: File[];
}

async function readBody(request: Request): Promise<ParsedBody> {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return { fields: (await request.json()) as Record<string, unknown>, files: [] };
  }
  const formData = await request.formData();
  const fields: Record<string, unknown> = {};
  const files: File[] = [];
  for (const [k, v] of formData.entries()) {
    if (typeof v === 'string') {
      fields[k] = v;
    } else if (k === 'files' && v.size > 0) {
      files.push(v);
    }
  }
  return { fields, files };
}

/**
 * Token del listado (GET/PATCH). Preferir `Authorization: Bearer <token>`: en la
 * URL queda en logs. `?token=` y `token` en el cuerpo se aceptan por compatibilidad.
 * Comparación en tiempo constante.
 */
function requireToken(request: Request, url: URL, body?: Record<string, unknown>): boolean {
  const expected = (env as unknown as Record<string, string>).CHANGE_REQUESTS_TOKEN;
  if (!expected) return false;
  const bearer = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const provided = bearer || url.searchParams.get('token') || (body ? String(body.token ?? '') : '');
  const a = Buffer.from(provided), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const POST: APIRoute = async ({ request }) => {
  if (!isAllowedOrigin(request)) return errorJSON('forbidden_origin', 'Origen no permitido', 403);
  if (!(await withinRateLimit('CHANGE_REQUEST_LIMITER', request))) {
    return errorJSON('rate_limited', 'Demasiadas solicitudes seguidas. Intenta en unos minutos.', 429);
  }
  try {
    // Cortafuegos barato antes de leer el cuerpo: 3 × 8 MB + margen de campos.
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > ATTACHMENTS.maxTotalBytes + 2 * 1024 * 1024) {
      return errorJSON('files_too_heavy', 'Los archivos suman más de 20 MB', 413);
    }

    const { fields, files } = await readBody(request);

    // Honeypot: invisible para personas. Respondemos éxito para no dar pistas.
    if (String(fields.website ?? '').trim()) {
      return json({ success: true });
    }

    const result = validate(fields);
    if (!result.ok) return errorJSON(result.code, result.message, 400);

    const db = (env as unknown as Record<string, D1Database>).DB;
    if (!db) return errorJSON('server_error', 'Base de datos no disponible', 500);

    const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
    const ipHash = await hashIp(ip);

    const recent = await countRecentByIp(db, ipHash, RATE_LIMIT.minutes);
    if (recent >= RATE_LIMIT.max) {
      return errorJSON('rate_limited', 'Demasiadas solicitudes seguidas. Intenta en unos minutos.', 429);
    }

    let code = await nextCode(db);

    // Los adjuntos se validan y suben ANTES de insertar: si un archivo es
    // inválido, no queda una solicitud a medias.
    let attachments: Attachment[] = [];
    if (files.length) {
      const bucket = (env as unknown as Record<string, R2Bucket>).VARSANA_IMAGES;
      if (!bucket) {
        return errorJSON('server_error', 'Almacenamiento no disponible', 500);
      }
      const origin = new URL(request.url).origin;
      const stored = await storeAttachments(bucket, files, code, origin);
      if (!stored.ok) return errorJSON(stored.code, stored.message, 400, stored.file ? { file: stored.file } : {});
      attachments = stored.attachments;
    }

    // nextCode lee y después inserta: dos solicitudes simultáneas pueden pedir el
    // mismo código y la segunda choca con el UNIQUE. Se reintenta con el siguiente.
    // (Los adjuntos conservan en su clave el código con que se subieron; sus URLs siguen válidas.)
    for (let intento = 0; ; intento++) {
      try {
        await insertChangeRequest(db, result.value, {
          code,
          ipHash,
          userAgent: request.headers.get('user-agent') || '',
          attachments,
        });
        break;
      } catch (e) {
        if (intento >= 3 || !/UNIQUE/i.test(e instanceof Error ? e.message : String(e))) throw e;
        code = await nextCode(db);
      }
    }

    await Promise.allSettled([
      sendTelegramMessage(buildChangeRequestMessage(result.value, code, attachments)),
      postToOpsroomFlow('SOLICITUDES', { ...buildOpsroomTask(result.value, code, attachments) }, 4000),
    ]);

    return json({
      success: true,
      code,
      message: 'Solicitud registrada',
      attachments: attachments.length,
    });
  } catch (error) {
    console.error('[change-requests] POST error:', error instanceof Error ? error.name : 'error');
    return errorJSON('server_error', 'No pudimos registrar la solicitud', 500);
  }
};

export const GET: APIRoute = async ({ request, url }) => {
  if (!requireToken(request, url)) return json({ success: false, message: 'No encontrado' }, 404);

  const db = (env as unknown as Record<string, D1Database>).DB;
  if (!db) return json({ success: false, message: 'Base de datos no disponible' }, 500);

  const status = url.searchParams.get('status');
  const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200);

  const where: string[] = [];
  const params: unknown[] = [];
  if (status && STATUSES.includes(status as ChangeRequestStatus)) {
    where.push('status = ?');
    params.push(status);
  }

  const sql = `SELECT id, code, requester_name, requester_contact, area, type, page, title,
                      description, priority, deadline, reference_url, status, attachments,
                      created_at, updated_at
               FROM change_requests ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
               ORDER BY CASE priority WHEN 'urgente' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END,
                        created_at DESC
               LIMIT ?`;
  const { results } = await db.prepare(sql).bind(...params, limit).all();

  // `attachments` viaja como texto JSON en D1; se devuelve ya parseado.
  const requests = results.map((row) => {
    const raw = (row as Record<string, unknown>).attachments;
    let parsed: Attachment[] = [];
    try {
      parsed = typeof raw === 'string' && raw ? (JSON.parse(raw) as Attachment[]) : [];
    } catch {
      parsed = [];
    }
    return { ...row, attachments: parsed };
  });

  return json({ success: true, count: requests.length, requests });
};

export const PATCH: APIRoute = async ({ request, url }) => {
  let fields: Record<string, unknown>;
  try {
    ({ fields } = await readBody(request));
  } catch {
    return json({ success: false, message: 'Cuerpo inválido' }, 400);
  }
  if (!requireToken(request, url, fields)) return json({ success: false, message: 'No encontrado' }, 404);

  const db = (env as unknown as Record<string, D1Database>).DB;
  if (!db) return json({ success: false, message: 'Base de datos no disponible' }, 500);

  const id = Number(fields.id);
  const status = String(fields.status ?? '');
  if (!Number.isInteger(id) || !STATUSES.includes(status as ChangeRequestStatus)) {
    return json({ success: false, message: 'id o status inválido' }, 400);
  }

  try {
    await db
      .prepare("UPDATE change_requests SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(status, id)
      .run();
  } catch {
    return json({ success: false, message: 'No pudimos actualizar la solicitud' }, 500);
  }

  return json({ success: true, id, status });
};
