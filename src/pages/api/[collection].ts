// src/pages/api/[collection].ts
import type { APIRoute } from "astro";
import { type CollectionKey } from "astro:content";
import { env } from "cloudflare:workers";
import { getSpanishCollection } from "@/src/lib/content-locale";
import { pageUrls, plainText, pricesText } from "@/src/lib/agent-api";

// ─── Constantes ────────────────────────────────────────────────────────────────

const MAX_ITEMS = 10;

// Sin CORS abierto: la consumen servidores (MCP, agentes), no navegadores de otros sitios.
const JSON_HEADERS: HeadersInit = {
  "Content-Type": "application/json",
  "Cache-Control": "public, max-age=300",
};

/** Colecciones públicas. Cualquier otro nombre responde 404. */
const PUBLIC_COLLECTIONS = new Set(["events", "pasadias", "hospedaje", "blog", "nosotros"]);

/** Del equipo solo se publica lo que el sitio ya muestra: sin inactivos ni datos de contacto personales. */
function publicData(collection: string, data: Record<string, unknown>): Record<string, unknown> {
  if (collection !== "nosotros") return data;
  const { correo: _c, telefono: _t, ...rest } = data;
  return rest;
}

/**
 * Pasadías: lo que necesita un agente además del frontmatter (enlace de reserva,
 * tarifas legibles y el texto completo). Las demás colecciones salen tal cual.
 */
function forAgents(collection: string, slug: string, data: Record<string, unknown>, body: string | undefined) {
  // Hospedaje: solo el enlace de su página (lo demás ya viene en el frontmatter).
  if (collection === "hospedaje") return pageUrls("hospedaje", slug);
  if (collection !== "pasadias") return {};
  return {
    ...pageUrls("pasadias", slug),
    tarifas_texto: pricesText(data.prices as { label: string; amount: number; min_quantity?: number }[]),
    detalle: plainText(body ?? ""),
  };
}

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Cupos de una pasadía en una fecha (misma clave que el checkout). Sin fila = nadie reservó = stock_max. */
async function pasadiaCupos(slug: string, fecha: string, stockMax: number): Promise<number | null> {
  try {
    const row = await env.DB.prepare(
      `SELECT stock_max - stock_reserved AS available FROM inventory
       WHERE content_type = 'pasadia' AND content_id = ? AND event_date = ?`,
    ).bind(slug, fecha).first<{ available: number }>();
    return row ? Math.max(0, row.available) : stockMax;
  } catch (err) {
    console.error("[GET /api/pasadias] D1", err instanceof Error ? err.message : err);
    return null;
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

// ─── Endpoint ──────────────────────────────────────────────────────────────────

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  try {
    const collectionName = params.collection as CollectionKey;
    if (!PUBLIC_COLLECTIONS.has(collectionName)) return jsonResponse({ error: "No encontrado" }, 404);
    const query = new URL(request.url).searchParams;
    const slug = query.get("slug");
    const fecha = query.get("fecha");
    // Solo las entradas en español (las traducciones en/<slug> no se exponen).
    const entries = (await getSpanishCollection(collectionName)).filter((e) => (e.data as { activo?: boolean }).activo !== false);

    // Detalle de un registro específico
    if (slug) {
      const entry = entries.find((e) => e.id === slug);

      if (!entry) {
        return jsonResponse({ error: "Registro no encontrado" }, 404);
      }

      const data = entry.data as Record<string, unknown>;
      const extra = forAgents(collectionName, entry.id, data, entry.body);
      // ?fecha=AAAA-MM-DD en una pasadía: cupos disponibles ese día.
      if (collectionName === "pasadias" && fecha) {
        if (!FECHA_RE.test(fecha)) return jsonResponse({ error: "fecha debe ser AAAA-MM-DD" }, 400);
        Object.assign(extra, { fecha, cupos_disponibles: await pasadiaCupos(entry.id, fecha, Number(data.stock_max ?? 0)) });
      }
      return jsonResponse({ slug: entry.id, ...publicData(collectionName, data), ...extra, body: entry.body }, 200);
    }

    // Lista sin body, máximo MAX_ITEMS
    const list = entries.filter((e) => (e.data as { listado?: boolean }).listado !== false).slice(0, MAX_ITEMS).map((e) => {
      const { body: _body, ...data } = e.data as any;
      return { slug: e.id, ...publicData(collectionName, data), ...forAgents(collectionName, e.id, data, e.body) };
    });

    return jsonResponse(list, 200);
  } catch (err) {
    console.error(`[GET /api/${params.collection}]`, err);
    return jsonResponse({ error: "Error interno del servidor" }, 500);
  }
};
