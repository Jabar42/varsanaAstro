import type { APIRoute } from "astro";
import { type CollectionEntry } from "astro:content";
import { env } from "cloudflare:workers";
import { getSpanishCollection } from "@/src/lib/content-locale";
import { pageUrls, plainText, pricesText } from "@/src/lib/agent-api";

// ─── Constantes ────────────────────────────────────────────────────────────────

const MAX_EVENTS = 5;

const JSON_HEADERS: HeadersInit = {
  "Content-Type": "application/json",
  // Reemplaza "*" por tu dominio si la API no es pública
  "Cache-Control": "public, max-age=300",
};

// ─── Tipos ─────────────────────────────────────────────────────────────────────

interface EventData {
  event_start: string;
  body?: string;
  stock_max?: number;
  prices?: { label: string; amount: number; min_quantity?: number }[];
  [key: string]: unknown;
}

type EventEntry = CollectionEntry<"events"> & { data: EventData };

// ─── Helpers ───────────────────────────────────────────────────────────────────

function isFutureEvent(entry: EventEntry, now: Date): boolean {
  const start = entry.data.event_start;
  return !!start && new Date(start) > now;
}

function sortByDate(a: EventEntry, b: EventEntry): number {
  return (
    new Date(a.data.event_start).getTime() -
    new Date(b.data.event_start).getTime()
  );
}

const isoDate = (d: unknown) => new Date(d as string).toISOString().slice(0, 10);

/**
 * Cupos disponibles por evento según D1 (la misma clave que usa el checkout:
 * content_type 'event', slug, fecha). Sin fila aún = nadie ha reservado = stock_max.
 * Si D1 falla, devuelve un mapa vacío y los cupos salen como null.
 */
async function availability(entries: EventEntry[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!entries.length) return map;
  try {
    const { results } = await env.DB.prepare(
      `SELECT content_id, event_date, stock_max - stock_reserved AS available FROM inventory
       WHERE content_type = 'event' AND content_id IN (${entries.map(() => "?").join(", ")})`,
    ).bind(...entries.map((e) => e.id)).all<{ content_id: string; event_date: string; available: number }>();
    for (const e of entries) map.set(e.id, e.data.stock_max ?? 0);
    for (const r of results ?? []) {
      const e = entries.find((x) => x.id === r.content_id);
      if (e && isoDate(e.data.event_start) === r.event_date) map.set(r.content_id, Math.max(0, r.available));
    }
  } catch (err) {
    console.error("[GET /api/events] D1", err instanceof Error ? err.message : err);
    map.clear();
  }
  return map;
}

/**
 * Lo que necesita un agente además de los datos del frontmatter: el enlace de reserva,
 * las tarifas legibles, el texto completo (itinerario, qué incluye, qué traer) y los cupos.
 */
function forAgents(entry: EventEntry, cupos: Map<string, number>) {
  const { body: _body, ...data } = entry.data;
  return {
    slug: entry.id,
    ...data,
    ...pageUrls("events", entry.id),
    tarifas_texto: pricesText(entry.data.prices),
    detalle: plainText(entry.body ?? ""),
    cupos_disponibles: cupos.has(entry.id) ? cupos.get(entry.id)! : null,
  };
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

// ─── Endpoint ──────────────────────────────────────────────────────────────────

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  try {
    const slug = new URL(request.url).searchParams.get("slug");
    // Solo eventos en español: el agente y los pagos usan el slug base.
    const entries = (await getSpanishCollection("events")) as EventEntry[];
    const now = new Date();

    const upcoming = entries
      .filter((e) => isFutureEvent(e, now))
      .sort(sortByDate);

    // Detalle de un evento específico (conserva `body` original por compatibilidad)
    if (slug) {
      const entry = upcoming.find((e) => e.id === slug);

      if (!entry) {
        return jsonResponse({ error: "Evento no encontrado" }, 404);
      }

      return jsonResponse({ ...forAgents(entry, await availability([entry])), body: entry.body }, 200);
    }

    // Listado de próximos eventos (sin el HTML del body; con `detalle` en texto plano)
    const list = upcoming.filter((e) => (e.data as { listado?: boolean }).listado !== false).slice(0, MAX_EVENTS);
    const cupos = await availability(list);
    return jsonResponse(list.map((e) => forAgents(e, cupos)), 200);

  } catch (err) {
    console.error("[GET /api/events]", err);
    return jsonResponse({ error: "Error interno del servidor" }, 500);
  }
};
