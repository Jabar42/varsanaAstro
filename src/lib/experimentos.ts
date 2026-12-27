/**
 * Experimentos: medir versiones distintas de una misma decisión (pruebas A/B).
 *
 * Un experimento es una pregunta («¿qué botón lleva a más pagos?»), sus variantes (la primera es la de siempre, el
 * control), el evento que cuenta como éxito (`meta`, un evento de Umami: «checkout», «whatsapp», «pago-aprobado»…) y
 * las páginas donde se ve.
 *
 * Cómo funciona:
 * 1. src/middleware.ts reparte a cada visitante en una variante de cada experimento activo, al azar y por partes
 *    iguales, y la recuerda 90 días en la cookie `varsana_exp`: quien vuelve ve siempre la misma versión.
 * 2. La página pregunta `variante(Astro, 'id')` y muestra la versión que toca.
 * 3. El Layout publica en <meta name="varsana-experimentos"> los experimentos de la página que se está viendo.
 *    public/analitica.js cuenta una exposición por sesión (evento «experimento» con `exp_<id>: variante`) y agrega
 *    `exp_<id>: variante` a la primera conversión de cada tipo en la sesión.
 * 4. Un pago lleva sus variantes a D1 (orders.experimentos) y el webhook de Bold manda «pago-aprobado» con ellas.
 * 5. El complemento Sitio web de Opsroom lee esta lista en /api/experimentos (antes en /.well-known/opsroom.json), cuenta exposiciones y
 *    conversiones por variante en Umami y muestra el resultado en el Inicio.
 *
 * Para empezar uno: agregarlo aquí y en public/.well-known/opsroom.json (una prueba exige que coincidan), usar
 * `variante()` en la página y publicar. Para terminarlo: `activo: false` (deja de repartirse; los resultados siguen).
 * Cambiar las variantes de un experimento ya empezado mezcla datos: mejor uno nuevo con otro id.
 */
export interface Experimento {
  /** Minúsculas, números y guiones. Es parte del nombre de la propiedad en Umami (`exp_<id>`). */
  id: string;
  /** La decisión que se quiere tomar, en palabras de quien la toma. */
  pregunta: string;
  /** La primera es el control (lo que había). */
  variantes: string[];
  /** Evento de Umami que cuenta como éxito. */
  meta: string;
  /** Rutas (sin /en) donde se ve el experimento: exacta («/events») o con todo lo que cuelga de ella («/events/*»). */
  paginas: string[];
  /** Fecha de inicio (AAAA-MM-DD): los resultados se cuentan desde ese día. */
  desde: string;
  activo: boolean;
}

export const EXPERIMENTOS: Experimento[] = [
  {
    // Las tarjetas de eventos dicen «PAREJA $200.000», que es el precio por persona en pareja: ¿se entiende mejor (y
    // abren más el evento) si dicen el total que paga la pareja, «PAREJA $400.000»? Solo cambia en tarjetas con precio
    // de pareja; las de precio general se ven igual en las dos versiones. Ver src/components/EventCard.astro.
    id: 'precio-pareja',
    pregunta: '¿Tarjeta de evento con precio de pareja por persona o total de la pareja?',
    variantes: ['por-persona', 'total-pareja'],
    meta: 'abrir-evento',
    paginas: ['/', '/events'],
    desde: '2026-12-18',
    activo: true,
  },
];

export const COOKIE_EXPERIMENTOS = 'varsana_exp';
export const DIAS_COOKIE = 90;
const NOMBRE = /^[a-z0-9][a-z0-9-]{0,39}$/;

/** «id~variante.id~variante» → { id: variante }, ignorando lo que no tenga forma válida. */
export function leerAsignacion(valor: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const par of String(valor ?? '').split('.')) {
    const [id, v] = par.split('~');
    if (id && v && NOMBRE.test(id) && NOMBRE.test(v)) out[id] = v;
  }
  return out;
}

export const escribirAsignacion = (m: Record<string, string>) =>
  Object.entries(m).map(([id, v]) => `${id}~${v}`).join('.');

/**
 * Las variantes de este visitante para los experimentos activos. `cookie` es el valor nuevo de la cookie, o null si no
 * cambió. Una variante que ya no existe se vuelve a sortear; los experimentos terminados salen de la cookie.
 */
export function asignar(
  valorCookie: string | null | undefined,
  lista: Experimento[] = EXPERIMENTOS,
  azar: () => number = Math.random,
): { variantes: Record<string, string>; cookie: string | null } {
  const antes = leerAsignacion(valorCookie);
  const variantes: Record<string, string> = {};
  for (const e of lista) {
    if (!e.activo || e.variantes.length < 2) continue;
    variantes[e.id] = e.variantes.includes(antes[e.id]) ? antes[e.id] : e.variantes[Math.floor(azar() * e.variantes.length) % e.variantes.length];
  }
  const cookie = escribirAsignacion(variantes);
  return { variantes, cookie: cookie === escribirAsignacion(antes) ? null : cookie };
}

const sinIdioma = (ruta: string) => (ruta === '/en' ? '/' : ruta.startsWith('/en/') ? ruta.slice(3) : ruta);
const enPagina = (ruta: string, patron: string) =>
  patron.endsWith('/*') ? ruta === patron.slice(0, -2) || ruta.startsWith(patron.slice(0, -1)) : ruta === patron;

/** Los experimentos que se ven en esta ruta, con la variante de este visitante. */
export function expuestos(ruta: string, variantes: Record<string, string>, lista: Experimento[] = EXPERIMENTOS): Record<string, string> {
  const r = sinIdioma(ruta);
  const out: Record<string, string> = {};
  for (const e of lista) {
    if (variantes[e.id] && e.paginas.some((p) => enPagina(r, p))) out[e.id] = variantes[e.id];
  }
  return out;
}

/** La variante que ve este visitante (la de control si no hay reparto: experimento inactivo, sin middleware…). */
export function variante(astro: { locals: { variantes?: Record<string, string> } }, id: string, lista: Experimento[] = EXPERIMENTOS): string {
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error(`Experimento desconocido: ${id}`);
  return astro.locals.variantes?.[id] ?? e.variantes[0];
}

/**
 * Lo que manda el navegador al pagar («id~variante.id~variante»), solo con experimentos y variantes que existen.
 * Null si no queda nada.
 */
export function experimentosSanos(valor: unknown, lista: Experimento[] = EXPERIMENTOS): string | null {
  if (typeof valor !== 'string' || valor.length > 400) return null;
  const m = leerAsignacion(valor);
  const validos = Object.fromEntries(Object.entries(m).filter(([id, v]) => lista.some((e) => e.id === id && e.variantes.includes(v))));
  const s = escribirAsignacion(validos);
  return s || null;
}

/** { exp_<id>: variante } para los datos de un evento de Umami. */
export const datosDeExperimentos = (valor: string | null | undefined): Record<string, string> =>
  Object.fromEntries(Object.entries(leerAsignacion(valor)).map(([id, v]) => [`exp_${id}`, v]));

/** Lo que publica /.well-known/opsroom.json para el complemento Sitio web de Opsroom. */
export const manifiesto = (lista: Experimento[] = EXPERIMENTOS) =>
  lista.map(({ id, pregunta, variantes, meta, desde, activo }) => ({ id, pregunta, variantes, meta, desde, activo }));
