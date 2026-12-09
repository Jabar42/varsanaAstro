// src/pages/api/[collection].ts
import type { APIRoute } from "astro";
import { type CollectionKey } from "astro:content";
import { getSpanishCollection } from "@/src/lib/content-locale";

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
    const slug = new URL(request.url).searchParams.get("slug");
    // Solo las entradas en español (las traducciones en/<slug> no se exponen).
    const entries = (await getSpanishCollection(collectionName)).filter((e) => (e.data as { activo?: boolean }).activo !== false);

    // Detalle de un registro específico
    if (slug) {
      const entry = entries.find((e) => e.id === slug);

      if (!entry) {
        return jsonResponse({ error: "Registro no encontrado" }, 404);
      }

      return jsonResponse({ slug: entry.id, ...publicData(collectionName, entry.data as Record<string, unknown>), body: entry.body }, 200);
    }

    // Lista sin body, máximo MAX_ITEMS
    const list = entries.slice(0, MAX_ITEMS).map((e) => {
      const { body: _body, ...data } = e.data as any;
      return { slug: e.id, ...publicData(collectionName, data) };
    });

    return jsonResponse(list, 200);
  } catch (err) {
    console.error(`[GET /api/${params.collection}]`, err);
    return jsonResponse({ error: "Error interno del servidor" }, 500);
  }
};
