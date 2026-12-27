/**
 * Middleware de idioma y normalización de URLs.
 *
 * - `/en/...` se reescribe internamente a la ruta en español con
 *   `locals.locale = 'en'`; las páginas traducen leyendo `getLocale(Astro)`.
 * - La URL siempre manda. Solo la raíz `/` redirige a `/en` cuando la cookie
 *   dice `en`, o en la primera visita si el navegador prefiere inglés.
 * - La cookie `varsana_locale` guarda el último idioma visto y la fija el
 *   servidor en cada página HTML (no en prefetch, API ni assets).
 * - URLs con barra final se redirigen 301 a la versión sin barra.
 * - www.varsana.com → varsana.com (301): un solo dominio para buscadores y Umami.
 * - Toda respuesta del Worker lleva cabeceras de seguridad (los archivos
 *   estáticos las reciben de public/_headers). La CSP va en Report-Only hasta
 *   comprobar que Bold, Umami, el chat y los mapas no se rompen con ella.
 * - Páginas internas (pago, solicitudes, design system): noindex; el
 *   resultado del pago además sin caché (muestra el nombre del cliente).
 * - API pública de solo lectura (src/lib/api-publica.ts): límite por IP, noindex
 *   (se puede leer, no se indexa como página) y una cuenta de qué agentes de
 *   fuera la leen. Las páginas anuncian el catálogo de APIs con la cabecera Link.
 */
import { defineMiddleware } from 'astro:middleware';
import { waitUntil } from 'cloudflare:workers';
import type { MiddlewareHandler } from 'astro';
import { LOCALE_COOKIE, type Locale } from './i18n/utils';
import { COOKIE_EXPERIMENTOS, DIAS_COOKIE, asignar } from './lib/experimentos';
import { estaSuspendida, respuestaDeSuspension } from './lib/suspension';
import { EVENTO_LECTURA, LINK_CATALOGO, RUTAS_PUBLICAS, agenteDe } from './lib/api-publica';
import { withinRateLimit } from './lib/form-guard';
import { enviarEventoServidor } from './lib/medicion';

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function isPrefetch(request: Request): boolean {
  const h = request.headers;
  return (
    h.get('sec-purpose')?.includes('prefetch') === true ||
    h.get('purpose') === 'prefetch' ||
    h.get('x-moz') === 'prefetch'
  );
}

function prefersEnglish(request: Request): boolean {
  const first = request.headers.get('accept-language')?.split(',')[0]?.trim().toLowerCase();
  return !!first && first.startsWith('en');
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://checkout.bold.co",
  "connect-src 'self' wss://opsroom.varsana.com https://*.bold.co",
  "frame-src https://checkout.bold.co https://*.bold.co https://maps.google.com https://www.google.com https://www.youtube-nocookie.com https://www.youtube.com",
  "img-src 'self' data: blob: https://i.ytimg.com https://*.bold.co",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.bold.co",
  "frame-ancestors 'self'",
].join('; ');

const NOINDEX = /^(?:\/en)?\/(?:pago|solicitud-cambios|design-system)(?:\/|$)/;

function secure(res: Response, pathname: string): Response {
  let out = res;
  const set = (k: string, v: string) => {
    try {
      out.headers.set(k, v);
    } catch {
      // Respuestas con cabeceras inmutables (p. ej. Response.redirect): copiar.
      out = new Response(out.body, out);
      out.headers.set(k, v);
    }
  };
  set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  set('X-Content-Type-Options', 'nosniff');
  set('Referrer-Policy', 'strict-origin-when-cross-origin');
  set('X-Frame-Options', 'SAMEORIGIN');
  set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  if (RUTAS_PUBLICAS.has(pathname)) set('X-Robots-Tag', 'noindex');
  if ((out.headers.get('content-type') || '').includes('text/html')) {
    set('Content-Security-Policy-Report-Only', CSP);
    set('Link', LINK_CATALOGO);
    if (NOINDEX.test(pathname)) set('X-Robots-Tag', 'noindex, nofollow');
    if (/^(?:\/en)?\/pago(?:\/|$)/.test(pathname)) set('Cache-Control', 'no-store');
  }
  return out;
}

/**
 * Cuenta en Umami (evento «lectura-agente») cada lectura de la API pública hecha por un agente de fuera, sin esperar
 * la respuesta de Umami. No cuenta a Opsroom71 ni a los navegadores (agenteDe). Nunca lanza: medir no rompe la API.
 */
function contarLectura(request: Request, pathname: string): void {
  try {
    const agente = agenteDe(request.headers.get('user-agent'));
    if (!agente) return;
    const envio = enviarEventoServidor({ nombre: EVENTO_LECTURA, url: pathname, datos: { agente, ruta: pathname } });
    waitUntil(envio);
  } catch {
    // sin contexto de ejecución (pruebas, desarrollo): no se cuenta
  }
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { hostname, pathname, search } = context.url;
  if (hostname === 'www.varsana.com') {
    return new Response(null, { status: 301, headers: { Location: `https://varsana.com${pathname}${search}` } });
  }
  if (RUTAS_PUBLICAS.has(pathname)) {
    if (!(await withinRateLimit('API_LIMITER', context.request))) {
      return secure(new Response(JSON.stringify({ error: 'Demasiadas consultas: espera un minuto.' }), {
        status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '60', 'Cache-Control': 'no-store' },
      }), pathname);
    }
    contarLectura(context.request, pathname);
  }
  // Suspensión temporal (src/lib/suspension.ts): las páginas muestran el aviso; API y pagos en curso siguen.
  if (estaSuspendida(pathname)) return secure(respuestaDeSuspension(), pathname);
  return secure((await route(context, next)) as Response, pathname);
});

const route: MiddlewareHandler = async (context, next) => {
  // El rewrite de /en vuelve a ejecutar el middleware: ya está resuelto.
  if (context.locals.locale) return next();

  const { pathname, search } = context.url;

  // API, assets de Astro, /.well-known y archivos estáticos: sin lógica de idioma ni cookies.
  if (pathname.startsWith('/api/') || pathname.startsWith('/_') || pathname.startsWith('/.well-known/') || /\.[a-z0-9]+$/i.test(pathname)) {
    return next();
  }

  // Normalizar barra final: /pasadias/ → /pasadias (la raíz se mantiene).
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return context.redirect(pathname.replace(/\/+$/, '') + search, 301);
  }

  // Experimentos (src/lib/experimentos.ts): la variante de cada uno, recordada 90 días. El rewrite de /en la hereda.
  const reparto = asignar(context.cookies.get(COOKIE_EXPERIMENTOS)?.value);
  context.locals.variantes = reparto.variantes;
  if (reparto.cookie !== null) {
    if (reparto.cookie) {
      context.cookies.set(COOKIE_EXPERIMENTOS, reparto.cookie, { path: '/', maxAge: DIAS_COOKIE * 86_400, sameSite: 'lax', httpOnly: true, secure: true });
    } else {
      context.cookies.delete(COOKIE_EXPERIMENTOS, { path: '/' });
    }
  }

  const cookieLocale = context.cookies.get(LOCALE_COOKIE)?.value;
  const remember = (locale: Locale) => {
    if (cookieLocale === locale || isPrefetch(context.request)) return;
    context.cookies.set(LOCALE_COOKIE, locale, {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      sameSite: 'lax',
      httpOnly: false,
    });
  };

  // Inglés: /en o /en/...
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const stripped = pathname === '/en' ? '/' : pathname.slice(3);
    if (stripped.startsWith('/api/')) return next(); // no existe /en/api → 404
    context.locals.locale = 'en';
    remember('en');
    return context.rewrite(stripped + search);
  }

  // Español
  context.locals.locale = 'es';

  if (pathname === '/') {
    if (cookieLocale === 'en') return context.redirect('/en' + search, 302);
    if (!cookieLocale && prefersEnglish(context.request)) {
      remember('en');
      return context.redirect('/en' + search, 302);
    }
  }

  remember('es');
  return next();
};
