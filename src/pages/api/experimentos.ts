/**
 * GET /api/experimentos — las pruebas A/B que corre el sitio (src/lib/experimentos.ts), para quien las mide: el
 * complemento «Sitio web» de Opsroom71 cuenta en Umami exposiciones y conversiones por variante. Fuente «experimentos»
 * de /openapi.json.
 */
import type { APIRoute } from 'astro';
import { EXPERIMENTOS, manifiesto } from '@/src/lib/experimentos';

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify(manifiesto(EXPERIMENTOS)), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
  });
