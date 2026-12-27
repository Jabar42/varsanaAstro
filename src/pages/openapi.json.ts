/** GET /openapi.json — la descripción OpenAPI 3.1 de la API pública del sitio (src/lib/api-publica.ts). */
import type { APIRoute } from 'astro';
import { TIPO_OPENAPI, documentoOpenApi } from '@/src/lib/api-publica';

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify(documentoOpenApi(), null, 2), {
    status: 200,
    headers: { 'Content-Type': TIPO_OPENAPI, 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' },
  });
