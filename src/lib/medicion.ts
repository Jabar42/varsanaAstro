/**
 * Proxy del contador de visitas (Umami) bajo el propio dominio.
 *
 * Los bloqueadores de anuncios cortan peticiones a umami-*.vercel.app y a rutas
 * conocidas como /script.js y /api/send. Servido desde varsana.com/api/v/ con
 * nombres neutros, el contador también cuenta a esos visitantes.
 *
 * - GET  /api/v/p.js → el script de Umami, con el envío apuntando a /api/v/e.
 * - POST /api/v/e    → reenvía el evento a Umami con la IP del visitante en
 *   `true-client-ip`. El fork de Umami (Jabar42/umami #1) toma de ahí la IP y
 *   calcula el país con GeoLite; sin esa cabecera vería la IP de Cloudflare.
 *
 * Solo acepta eventos del sitio de Varsana: no es un relé abierto hacia Umami.
 */
export const UMAMI = 'https://umami-beta-livid.vercel.app';
export const SITIO_UMAMI = '053d3a9c-261e-44c7-8137-af1cc1a0e82c';
export const RUTA_ENVIO = '/e';
const MAX_CUERPO = 16 * 1024;
const TIPOS = new Set(['event', 'identify']);

type Pedir = typeof fetch;

/** El script de Umami con el envío en `RUTA_ENVIO` en vez de /api/send. Null si su forma cambió. */
export function reescribirScript(codigo: string): string | null {
  const partes = codigo.split('}/api/send`');
  if (partes.length !== 2) return null;
  return partes.join(`}${RUTA_ENVIO}\``);
}

export async function servirScript(pedir: Pedir = fetch): Promise<Response> {
  const r = await pedir(`${UMAMI}/script.js`, { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit);
  if (!r.ok) return new Response('', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  const codigo = reescribirScript(await r.text());
  // Si Umami cambió el script, mejor no contar que contar mal: el envío iría a una ruta que no existe.
  if (!codigo) return new Response('', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  return new Response(codigo, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

const rechazo = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function reenviarEvento(request: Request, pedir: Pedir = fetch): Promise<Response> {
  if (!(request.headers.get('content-type') || '').includes('application/json')) return rechazo(415);
  const largo = Number(request.headers.get('content-length') || 0);
  if (largo > MAX_CUERPO) return rechazo(413);
  const cuerpo = await request.text();
  if (cuerpo.length > MAX_CUERPO) return rechazo(413);

  let datos: { type?: unknown; payload?: { website?: unknown } };
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return rechazo(400);
  }
  if (!TIPOS.has(String(datos?.type)) || datos?.payload?.website !== SITIO_UMAMI) return rechazo(403);

  const cabeceras = new Headers({
    'Content-Type': 'application/json',
    'User-Agent': request.headers.get('user-agent') || '',
  });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) cabeceras.set('true-client-ip', ip);
  const cache = request.headers.get('x-umami-cache');
  if (cache) cabeceras.set('x-umami-cache', cache);

  try {
    const r = await pedir(`${UMAMI}/api/send`, { method: 'POST', headers: cabeceras, body: cuerpo });
    return new Response(await r.text(), {
      status: r.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return rechazo(502);
  }
}
