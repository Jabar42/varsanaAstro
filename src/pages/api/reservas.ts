/**
 * GET /api/reservas — lo que el equipo necesita para la lista de asistentes y el calendario.
 *
 * Lo lee Opsroom (complemento «Reservas») con `Authorization: Bearer $OPSROOM_RESERVAS_TOKEN`. Sin esa clave
 * (o sin el secret configurado) responde 404, como si no existiera. Solo lectura: no cambia nada en D1.
 *
 *   ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD   (por defecto: de hace 7 días a 90 días adelante; máximo 120 días)
 *
 * Devuelve:
 * - `fechas`: cada evento o pasadía con fecha en ese rango (los eventos publicados salen aunque nadie haya
 *   reservado), con sus cupos y sus reservas pagadas o en proceso de pago.
 * - `estadias`: postulaciones al voluntariado cuya estancia toca ese rango (sin salud ni alimentación).
 *
 * Trae datos personales (documento, teléfono): nunca se guarda en caché ni se registra en logs.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { timingSafeEqual } from 'node:crypto';
import { getSpanishCollection } from '@/src/lib/content-locale';
import { PENDING_ORDER_TTL_MINUTES, sqliteCutoff } from '@/src/lib/db-d1';
import { addDays, isCalendarDate, todayInBogota } from '@/src/lib/form-guard';

export const prerender = false;

export const MAX_RANGE_DAYS = 120;
const MAX_ORDERS = 2000;
const MAX_STAYS = 500;

const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

/** Solo por cabecera (una clave en la dirección quedaría en registros). Comparación en tiempo constante. */
function authorized(request: Request): boolean {
  const expected = ((env as unknown as Record<string, string | undefined>).OPSROOM_RESERVAS_TOKEN ?? '').trim();
  if (expected.length < 24) return false;
  const provided = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]?.trim() ?? '';
  const a = Buffer.from(provided), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const isoDate = (d: unknown) => new Date(d as string).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

function parseJsonList(raw: unknown): unknown[] {
  if (typeof raw !== 'string' || !raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v : []; } catch { return []; }
}

interface OrderRow {
  bold_order_id: string; content_type: string; content_id: string; event_date: string; status: string;
  customer_name: string; customer_email: string; customer_phone: string | null;
  customer_document_type: string | null; customer_document: string | null; customer_city: string | null;
  attendees: string | null; quantity: number; amount: number; currency: string; ticket_details: string | null;
  created_at: string;
}
interface InventoryRow { content_type: string; content_id: string; event_date: string; stock_max: number }
interface StayRow {
  id: number; nombre: string; email: string; telefono: string | null; pais: string | null;
  llegada: string; salida: string; noches: number; created_at: string;
}
interface Fecha {
  tipo: 'evento' | 'pasadia'; id: string; titulo: string; fecha: string; termina: string | null;
  cupos_max: number | null; cupos_pagados: number; cupos_en_pago: number; reservas: Record<string, unknown>[];
}

const esLineaDeAporte = (e: unknown) => !!e && typeof e === 'object' && (e as { aporte?: unknown }).aporte === true;

export const GET: APIRoute = async ({ request, url }) => {
  if (!authorized(request)) return json({ error: 'No encontrado' }, 404);

  const today = todayInBogota();
  const desde = url.searchParams.get('desde') ?? addDays(today, -7);
  // `desde` se comprueba antes de sumarle días: una fecha que no existe no llega a `addDays`.
  const hasta = url.searchParams.get('hasta') ?? (isCalendarDate(desde) ? addDays(desde, 97) : '');
  if (!isCalendarDate(desde) || !isCalendarDate(hasta) || hasta < desde) {
    return json({ error: 'Rango inválido: desde y hasta van como AAAA-MM-DD' }, 400);
  }
  if (daysBetween(desde, hasta) > MAX_RANGE_DAYS) {
    return json({ error: `El rango no puede pasar de ${MAX_RANGE_DAYS} días` }, 400);
  }

  const db = (env as unknown as Record<string, D1Database | undefined>).DB;
  if (!db) return json({ error: 'Base de datos no disponible' }, 503);

  try {
    // Una orden pendiente más vieja que el plazo ya no retiene cupo (expira en el siguiente checkout de esa fecha).
    const cutoff = sqliteCutoff(PENDING_ORDER_TTL_MINUTES);
    const [orders, inventory, stays, events, pasadias] = await Promise.all([
      db.prepare(
        `SELECT bold_order_id, content_type, content_id, event_date, status, customer_name, customer_email,
                customer_phone, customer_document_type, customer_document, customer_city, attendees,
                quantity, amount, currency, ticket_details, created_at
         FROM orders
         WHERE event_date >= ? AND event_date <= ?
           AND (status = 'paid' OR (status = 'pending' AND created_at >= ?))
         ORDER BY event_date, created_at LIMIT ?`,
      ).bind(desde, hasta, cutoff, MAX_ORDERS).all<OrderRow>(),
      db.prepare(
        `SELECT content_type, content_id, event_date, stock_max FROM inventory WHERE event_date >= ? AND event_date <= ?`,
      ).bind(desde, hasta).all<InventoryRow>(),
      db.prepare(
        `SELECT id, nombre, email, telefono, pais, llegada, salida, noches, created_at
         FROM volunteer_applications WHERE llegada <= ? AND salida >= ? ORDER BY llegada, id LIMIT ?`,
      ).bind(hasta, desde, MAX_STAYS).all<StayRow>(),
      getSpanishCollection('events'),
      getSpanishCollection('pasadias'),
    ]);

    const titles = new Map<string, string>();
    const stockOf = new Map<string, number>();
    for (const e of events) { titles.set(`event|${e.id}`, e.data.title); stockOf.set(`event|${e.id}`, e.data.stock_max); }
    for (const p of pasadias) { titles.set(`pasadia|${p.id}`, p.data.title); stockOf.set(`pasadia|${p.id}`, p.data.stock_max); }

    const fechas = new Map<string, Fecha>();
    const fechaDe = (contentType: string, id: string, fecha: string): Fecha => {
      const key = `${contentType}|${id}|${fecha}`;
      let f = fechas.get(key);
      if (!f) {
        f = {
          tipo: contentType === 'event' ? 'evento' : 'pasadia', id,
          titulo: titles.get(`${contentType}|${id}`) ?? id.replace(/-/g, ' '),
          fecha, termina: null, cupos_max: stockOf.get(`${contentType}|${id}`) ?? null,
          cupos_pagados: 0, cupos_en_pago: 0, reservas: [],
        };
        fechas.set(key, f);
      }
      return f;
    };

    // Los eventos publicados salen en el calendario aunque todavía nadie haya reservado.
    for (const e of events) {
      const start = isoDate(e.data.event_start);
      const end = e.data.event_end ? isoDate(e.data.event_end) : null;
      if (start > hasta || (end ?? start) < desde) continue;
      fechaDe('event', e.id, start).termina = end && end > start ? end : null;
    }
    for (const i of inventory.results ?? []) fechaDe(i.content_type, i.content_id, i.event_date).cupos_max = i.stock_max;
    for (const o of orders.results ?? []) {
      const f = fechaDe(o.content_type, o.content_id, o.event_date);
      const pagada = o.status === 'paid';
      if (pagada) f.cupos_pagados += o.quantity; else f.cupos_en_pago += o.quantity;
      f.reservas.push({
        orden: o.bold_order_id,
        estado: pagada ? 'pagada' : 'en-pago',
        nombre: o.customer_name,
        correo: o.customer_email,
        telefono: o.customer_phone ?? '',
        documento_tipo: o.customer_document_type ?? '',
        documento: o.customer_document ?? '',
        ciudad: o.customer_city ?? '',
        cupos: o.quantity,
        total: o.amount,
        moneda: o.currency,
        // El té que se suma a la reserva no es una entrada: va aparte para que nadie lo cuente como cupo.
        entradas: parseJsonList(o.ticket_details).filter((e) => !esLineaDeAporte(e)),
        aporte: parseJsonList(o.ticket_details).filter(esLineaDeAporte).reduce((n: number, e) => n + (Number((e as { amount?: unknown }).amount) || 0), 0),
        acompanantes: parseJsonList(o.attendees),
        creada: `${o.created_at.replace(' ', 'T')}Z`,
      });
    }

    return json({
      opsroom: 1,
      generado: new Date().toISOString(),
      desde, hasta,
      completo: (orders.results?.length ?? 0) < MAX_ORDERS && (stays.results?.length ?? 0) < MAX_STAYS,
      fechas: [...fechas.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.titulo.localeCompare(b.titulo)),
      estadias: (stays.results ?? []).map((s) => ({
        tipo: 'voluntariado', id: String(s.id), nombre: s.nombre, correo: s.email, telefono: s.telefono ?? '',
        pais: s.pais ?? '', llegada: s.llegada, salida: s.salida, noches: s.noches,
        creada: `${s.created_at.replace(' ', 'T')}Z`,
      })),
    });
  } catch (err) {
    // Nunca el detalle: puede traer datos de clientes.
    console.error('[GET /api/reservas]', err instanceof Error ? err.name : 'error');
    return json({ error: 'No se pudo leer las reservas' }, 500);
  }
};
