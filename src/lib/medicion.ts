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
 * - GET  /api/v/g.js → el grabador de sesiones de Umami, enviando a /api/v/r.
 * - POST /api/v/r    → reenvía los trozos de grabación, igual que /api/v/e.
 *
 * Solo acepta eventos del sitio de Varsana: no es un relé abierto hacia Umami.
 *
 * Bots: Umami ya descarta los user-agent de bots conocidos. Aquí se descartan además las visitas desde centros de datos
 * (nubes y hostings: ahí no navegan personas), los navegadores sin interfaz y los de escritorio con una pantalla que
 * no es de un monitor (ver `pantallaDeBot`). Se responde como si se hubiera contado,
 * con `disabled`, para que el script deje de enviar en esa página. Cada descarte queda en los registros del Worker.
 *
 * `enviarEventoServidor` manda un evento desde el servidor (el pago aprobado, desde el webhook de Bold), en la sesión
 * del visitante si se tiene su token de Umami.
 */
export const UMAMI = 'https://umami-beta-livid.vercel.app';
export const SITIO_UMAMI = '053d3a9c-261e-44c7-8137-af1cc1a0e82c';
export const RUTA_ENVIO = '/e';
export const RUTA_GRABACION = '/r';
const MAX_CUERPO = 16 * 1024;
const MAX_GRABACION = 1024 * 1024;
const TIPOS = new Set(['event', 'identify']);

/**
 * Sistemas autónomos de nubes y hostings (Cloudflare los da en request.cf.asn). No incluye los de redes privadas de
 * personas (iCloud Private Relay va por Akamai, Cloudflare y Fastly, que no están aquí).
 */
export const ASN_DE_CENTROS_DE_DATOS = new Set([
  16509, 14618, 8987, // Amazon (AWS)
  15169, 396982, 19527, // Google Cloud
  8075, 8068, // Microsoft (Azure)
  14061, // DigitalOcean
  16276, // OVH
  24940, 213230, // Hetzner
  63949, // Linode (Akamai Cloud)
  20473, // Vultr (Choopa)
  31898, // Oracle Cloud
  45102, 37963, // Alibaba Cloud
  132203, 45090, // Tencent Cloud
  9009, // M247
  212238, // Datacamp
  51167, // Contabo
  12876, // Scaleway
  202425, // IP Volume
  135377, // UCloud
]);
const UA_AUTOMATIZADO = /HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium|Chrome-Lighthouse|GTmetrix/i;   // los bots conocidos ya los descarta Umami (isbot)

/**
 * Pantalla que declara un navegador de escritorio y que ningún monitor tiene: 1280x1200 o cuadrada. Es la ventana por
 * defecto de navegadores manejados por programa que sí ejecutan JavaScript, salen por IP de hogares (no los ve la
 * lista de centros de datos) y no se anuncian como automatizados. El 1 y 2-ene-2027 fueron 85 de las 104 visitas de
 * Windows a /en, todas de una página. En celulares y tabletas no se mira: ahí la pantalla sí puede ser cualquiera.
 */
const UA_MOVIL = /Mobi|Android|iPhone|iPad|iPod/i;
export function pantallaDeBot(pantalla: unknown, ua: string): boolean {
  if (typeof pantalla !== 'string' || UA_MOVIL.test(ua)) return false;
  const m = /^(\d+)x(\d+)$/.exec(pantalla);
  return !!m && (pantalla === '1280x1200' || m[1] === m[2]);
}

/** Por qué no cuenta esta visita, o null si cuenta. `pantalla` es la que manda el contador («1920x1080»). */
export function motivoDeDescarte(request: Request, pantalla?: unknown): string | null {
  const cf = (request as Request & { cf?: { asn?: number } }).cf;
  if (cf?.asn && ASN_DE_CENTROS_DE_DATOS.has(cf.asn)) return `centro de datos (AS${cf.asn})`;
  const ua = request.headers.get('user-agent') || '';
  if (!ua) return 'sin user-agent';
  if (UA_AUTOMATIZADO.test(ua)) return 'navegador automatizado';
  if (pantallaDeBot(pantalla, ua)) return `pantalla de bot (${pantalla})`;
  return null;
}

/** El token de sesión de Umami que manda el navegador al pagar (un JWT), o null. */
export function sesionSana(valor: unknown): string | null {
  return typeof valor === 'string' && valor.length <= 1000 && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(valor) ? valor : null;
}

type Pedir = typeof fetch;

/** El script de Umami con el envío en `RUTA_ENVIO` en vez de /api/send. Null si su forma cambió. */
export function reescribirScript(codigo: string): string | null {
  return reescribir(codigo, '}/api/send`', `}${RUTA_ENVIO}\``);
}

/** El grabador de Umami con el envío en `RUTA_GRABACION` en vez de /api/record. Null si su forma cambió. */
export function reescribirGrabador(codigo: string): string | null {
  return reescribir(codigo, '}/api/record`', `}${RUTA_GRABACION}\``);
}

function reescribir(codigo: string, de: string, a: string): string | null {
  const partes = codigo.split(de);
  return partes.length === 2 ? partes.join(a) : null;
}

export const servirScript = (pedir: Pedir = fetch) => servir('/script.js', reescribirScript, pedir);
export const servirGrabador = (pedir: Pedir = fetch) => servir('/recorder.js', reescribirGrabador, pedir);

async function servir(ruta: string, reescribirlo: (c: string) => string | null, pedir: Pedir): Promise<Response> {
  const r = await pedir(`${UMAMI}${ruta}`, { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit);
  if (!r.ok) return new Response('', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  const codigo = reescribirlo(await r.text());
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

const descartada = (motivo: string, ruta: string) => {
  console.log(JSON.stringify({ medicion: 'descartada', motivo, ruta }));
  return new Response('{"disabled":true}', { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
};

export const reenviarEvento = (request: Request, pedir: Pedir = fetch) =>
  reenviar(request, { ruta: '/api/send', max: MAX_CUERPO, tipos: TIPOS }, pedir);

export const reenviarGrabacion = (request: Request, pedir: Pedir = fetch) =>
  reenviar(request, { ruta: '/api/record', max: MAX_GRABACION, tipos: new Set(['record']) }, pedir);

async function reenviar(request: Request, destino: { ruta: string; max: number; tipos: Set<string> }, pedir: Pedir): Promise<Response> {
  if (!(request.headers.get('content-type') || '').includes('application/json')) return rechazo(415);
  const largo = Number(request.headers.get('content-length') || 0);
  if (largo > destino.max) return rechazo(413);
  const cuerpo = await request.text();
  if (cuerpo.length > destino.max) return rechazo(413);

  let datos: { type?: unknown; payload?: { website?: unknown; screen?: unknown } };
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return rechazo(400);
  }
  if (!destino.tipos.has(String(datos?.type)) || datos?.payload?.website !== SITIO_UMAMI) return rechazo(403);
  const motivo = motivoDeDescarte(request, datos.payload?.screen);
  if (motivo) return descartada(motivo, destino.ruta);

  const cabeceras = new Headers({
    'Content-Type': 'application/json',
    'User-Agent': request.headers.get('user-agent') || '',
  });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) cabeceras.set('true-client-ip', ip);
  const cache = request.headers.get('x-umami-cache');
  if (cache) cabeceras.set('x-umami-cache', cache);

  try {
    const r = await pedir(`${UMAMI}${destino.ruta}`, { method: 'POST', headers: cabeceras, body: cuerpo });
    return new Response(await r.text(), {
      status: r.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return rechazo(502);
  }
}

/** User-agent de los eventos que manda el servidor: de navegador para que Umami no lo tome por bot. */
const UA_SERVIDOR = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 VarsanaServidor/1';

/**
 * Un evento de Umami mandado por el servidor. Con `sesion` (el token x-umami-cache del navegador) cuenta en la visita
 * de esa persona; sin él, como una sesión aparte. Nunca lanza: la analítica no puede romper un pago.
 */
export async function enviarEventoServidor(
  evento: { nombre: string; url: string; datos?: Record<string, string | number>; sesion?: string | null },
  pedir?: Pedir,
): Promise<boolean> {
  try {
    const cabeceras: Record<string, string> = { 'Content-Type': 'application/json', 'User-Agent': UA_SERVIDOR };
    if (evento.sesion) cabeceras['x-umami-cache'] = evento.sesion;
    const cuerpo = JSON.stringify({
      type: 'event',
      payload: { website: SITIO_UMAMI, hostname: 'varsana.com', url: evento.url, language: 'es', screen: '0x0', name: evento.nombre, data: evento.datos ?? {} },
    });
    const r = await (pedir ?? fetch)(`${UMAMI}/api/send`, { method: 'POST', headers: cabeceras, body: cuerpo, signal: AbortSignal.timeout(5000) });
    return r.ok;
  } catch {
    return false;
  }
}
