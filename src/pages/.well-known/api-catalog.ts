/**
 * /.well-known/api-catalog — el catálogo de APIs del sitio (RFC 9727), en formato Linkset (RFC 9264).
 * GET devuelve el catálogo; HEAD, la cabecera Link con la relación `api-catalog`, como pide el RFC.
 */
import type { APIRoute } from 'astro';
import { LINK_CATALOGO, TIPO_CATALOGO, catalogoDeApis } from '@/src/lib/api-publica';

export const prerender = false;

const cabeceras = { 'Content-Type': TIPO_CATALOGO, Link: LINK_CATALOGO, 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' };

export const GET: APIRoute = () => new Response(JSON.stringify(catalogoDeApis(), null, 2), { status: 200, headers: cabeceras });
export const HEAD: APIRoute = () => new Response(null, { status: 200, headers: cabeceras });
