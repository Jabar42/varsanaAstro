/**
 * La API pública de solo lectura del sitio, descrita con estándares abiertos. Una sola lista (`FUENTES`) de la que salen:
 *
 * - `/openapi.json` — la descripción OpenAPI 3.1 de cada ruta (qué devuelve, qué parámetros acepta).
 * - `/.well-known/api-catalog` — el catálogo de APIs del sitio (RFC 9727, formato Linkset de RFC 9264) que apunta a esa
 *   descripción con la relación `service-desc` (RFC 8631). Es lo que un agente busca para saber que hay una API.
 * - `/llms.txt` — el índice en texto para modelos (propuesta informal de llmstxt.org).
 * - `public/robots.txt` — una prueba exige que permita cada ruta de esta lista (el resto de `/api/` sigue cerrado).
 *
 * Quién la lee: cualquier agente de fuera y el complemento «Sitio web» de Opsroom71 (Ananda). Todos por el mismo canal.
 * Una fuente nueva para los agentes = su ruta JSON + su entrada aquí. El `id` es el `operationId`: es el nombre con el
 * que los agentes la piden, así que no se cambia.
 *
 * Sin dependencias del Worker: lo usan las rutas, el middleware y las pruebas.
 */
import { SITE } from './agent-api';

type Esquema = Record<string, unknown>;

export interface Parametro {
  nombre: string;
  descripcion: string;
  /** Expresión regular que debe cumplir el valor (va como `pattern` en el esquema). */
  patron: string;
  ejemplo?: string;
}

export interface Fuente {
  /** `operationId`. Minúsculas, números y guiones. */
  id: string;
  ruta: string;
  nombre: string;
  descripcion: string;
  parametros: Parametro[];
  /** Esquema JSON de la respuesta 200. */
  respuesta: Esquema;
  /** Con `slug`, responde 404 si no existe. */
  puedeNoExistir?: boolean;
}

export const VERSION_API = '1.0.0';
export const RUTA_OPENAPI = '/openapi.json';
export const RUTA_CATALOGO = '/.well-known/api-catalog';
export const TIPO_OPENAPI = 'application/vnd.oai.openapi+json;version=3.1';
export const PERFIL_CATALOGO = 'https://www.rfc-editor.org/info/rfc9727';
export const TIPO_CATALOGO = `application/linkset+json; profile="${PERFIL_CATALOGO}"`;
/** Cabecera `Link` que anuncia el catálogo (RFC 9727, sección 3). */
export const LINK_CATALOGO = `<${RUTA_CATALOGO}>; rel="api-catalog"`;

const texto = (description: string): Esquema => ({ type: 'string', description });
const SLUG: Parametro = { nombre: 'slug', descripcion: 'Identificador de un registro (el campo slug del listado)', patron: '^[a-z0-9-]{1,80}$' };

const evento: Esquema = {
  type: 'object',
  required: ['slug', 'url', 'tarifas_texto', 'detalle', 'cupos_disponibles'],
  properties: {
    slug: texto('Identificador del evento'),
    title: texto('Nombre del evento'),
    event_start: { type: 'string', format: 'date-time', description: 'Cuándo empieza' },
    url: { type: 'string', format: 'uri', description: 'Página del evento, donde se reserva y se paga' },
    url_en: { type: 'string', format: 'uri', description: 'La misma página en inglés' },
    tarifas_texto: texto('Tarifas en pesos colombianos, en una línea. Una tarifa con mínimo de personas es por persona y trae el total del mínimo.'),
    detalle: texto('Itinerario, qué incluye y qué traer, en texto plano'),
    cupos_disponibles: { type: ['integer', 'null'], description: 'Cupos que quedan; null si no se pudo consultar' },
  },
};

const pasadia: Esquema = {
  type: 'object',
  required: ['slug', 'url', 'tarifas_texto', 'detalle'],
  properties: {
    slug: texto('Identificador de la pasadía'),
    title: texto('Nombre de la pasadía'),
    duration: texto('Duración'),
    url: { type: 'string', format: 'uri', description: 'Página de la pasadía, donde se reserva y se paga' },
    url_en: { type: 'string', format: 'uri', description: 'La misma página en inglés' },
    tarifas_texto: texto('Tarifas en pesos colombianos, en una línea'),
    detalle: texto('Qué se hace y qué incluye, en texto plano'),
    fecha: { type: 'string', format: 'date', description: 'El día consultado (solo con slug y fecha)' },
    cupos_disponibles: { type: ['integer', 'null'], description: 'Cupos de ese día (solo con slug y fecha); null si no se pudo consultar' },
  },
};

const alojamiento: Esquema = {
  type: 'object',
  required: ['slug', 'nombre', 'url'],
  properties: {
    slug: texto('Identificador del alojamiento'),
    nombre: texto('Nombre del alojamiento'),
    descripcion: texto('Descripción corta'),
    valor_por_persona_noche: texto('Valor por persona y por noche, en pesos colombianos'),
    servicios_incluidos: { type: 'array', items: { type: 'string' } },
    check_in_out: texto('Horas de entrada y salida'),
    url: { type: 'string', format: 'uri', description: 'Página del alojamiento' },
    url_en: { type: 'string', format: 'uri', description: 'La misma página en inglés' },
  },
};

const unoOLista = (esquema: string): Esquema => ({
  oneOf: [{ type: 'array', items: { $ref: `#/components/schemas/${esquema}` } }, { $ref: `#/components/schemas/${esquema}` }],
});

const ESQUEMAS: Record<string, Esquema> = {
  Evento: evento,
  Pasadia: pasadia,
  Alojamiento: alojamiento,
  Voluntariado: {
    type: 'object',
    required: ['nombre', 'aporte', 'requisitos', 'postular'],
    properties: {
      nombre: texto('Nombre del programa'),
      resumen: texto('Resumen'),
      aporte: {
        type: 'object',
        required: ['tarifas_texto'],
        properties: { tarifas_texto: texto('Aporte por noche según la duración de la estancia'), calculo: texto('Cómo se calcula el total'), pago: texto('Cómo se asegura el cupo: enlace de pago en el correo de aceptación y pago del 100 % antes de llegar') },
      },
      requisitos: {
        type: 'object',
        required: ['edad_minima', 'estancia_maxima_noches'],
        properties: { edad_minima: { type: 'integer' }, estancia_maxima_noches: { type: 'integer' }, acuerdos_de_convivencia: { type: 'array', items: { type: 'string' } } },
      },
      postular: {
        type: 'object',
        required: ['url'],
        properties: { url: { type: 'string', format: 'uri', description: 'Formulario para postularse' }, url_en: { type: 'string', format: 'uri' } },
      },
    },
  },
  Restaurante: {
    type: 'object',
    required: ['nombre', 'descripcion', 'servicios', 'url'],
    properties: {
      nombre: texto('Nombre del restaurante'),
      resumen: texto('Resumen'),
      descripcion: texto('Descripción'),
      cocina: texto('Tipo de cocina'),
      servicios: { type: 'array', items: { type: 'string' } },
      ubicacion: texto('Dónde queda'),
      url: { type: 'string', format: 'uri', description: 'Página del restaurante' },
      url_en: { type: 'string', format: 'uri' },
    },
  },
  Experimento: {
    type: 'object',
    required: ['id', 'pregunta', 'variantes', 'meta', 'desde', 'activo'],
    properties: {
      id: texto('Identificador; en la analítica es la propiedad exp_<id>'),
      pregunta: texto('La decisión que se quiere tomar'),
      variantes: { type: 'array', minItems: 2, items: { type: 'string' }, description: 'La primera es la de siempre (el control)' },
      meta: texto('Evento de la analítica que cuenta como éxito'),
      desde: { type: 'string', format: 'date', description: 'Desde qué día se cuentan los resultados' },
      activo: { type: 'boolean' },
    },
  },
  Error: { type: 'object', required: ['error'], properties: { error: texto('Qué pasó') } },
};

export const FUENTES: Fuente[] = [
  {
    id: 'eventos', ruta: '/api/events', nombre: 'Próximos eventos',
    descripcion: 'Eventos y temazcales con fecha que todavía no han pasado (máximo 5). Cada uno trae fecha (event_start), tarifas_texto, detalle (itinerario, qué incluye, qué traer), cupos_disponibles y url de reserva. Con slug, un solo evento.',
    parametros: [{ ...SLUG, descripcion: 'Identificador de un evento (el campo slug del listado)' }],
    respuesta: unoOLista('Evento'), puedeNoExistir: true,
  },
  {
    id: 'pasadias', ruta: '/api/pasadias', nombre: 'Pasadías',
    descripcion: 'Planes de un día que se pueden reservar cualquier fecha. Cada uno trae tarifas_texto, duración, detalle y url de reserva. Con slug y fecha (AAAA-MM-DD) trae también los cupos_disponibles de ese día.',
    parametros: [
      { ...SLUG, descripcion: 'Identificador de una pasadía (el campo slug del listado)' },
      { nombre: 'fecha', descripcion: 'Día a consultar, AAAA-MM-DD (solo junto con slug)', patron: '^\\d{4}-\\d{2}-\\d{2}$', ejemplo: '2027-01-15' },
    ],
    respuesta: unoOLista('Pasadia'), puedeNoExistir: true,
  },
  {
    id: 'voluntariado', ruta: '/api/voluntariado', nombre: 'Programa de voluntariado',
    descripcion: 'Cómo es el voluntariado en la aldea: qué labores se hacen (unas 4 horas al día), qué incluye la estancia, el aporte por noche según la duración (tarifas_texto) y cómo se asegura el cupo (aporte.pago: se paga el 100 % antes de llegar, con el enlace del correo de aceptación), requisitos (edad mínima, estancia máxima, acuerdos de convivencia), preguntas frecuentes y el enlace del formulario para postularse (postular.url). Con locale=en, en inglés.',
    parametros: [{ nombre: 'locale', descripcion: 'Idioma de los textos: es (por defecto) o en', patron: '^(es|en)$', ejemplo: 'en' }],
    respuesta: { $ref: '#/components/schemas/Voluntariado' },
  },
  {
    id: 'hospedaje', ruta: '/api/hospedaje', nombre: 'Hospedaje',
    descripcion: 'Alojamientos de la aldea, incluida la zona de camping. Cada uno trae nombre, descripción, valor por persona y noche, servicios incluidos, horas de entrada y salida y la url de su página. Con slug, uno solo. No trae disponibilidad por fecha: se confirma con el equipo.',
    parametros: [{ ...SLUG, descripcion: 'Identificador de un alojamiento (el campo slug del listado)' }],
    respuesta: unoOLista('Alojamiento'), puedeNoExistir: true,
  },
  {
    id: 'restaurante', ruta: '/api/restaurante', nombre: 'Restaurante campestre',
    descripcion: 'El restaurante vegetariano de la aldea: qué ofrece, sus servicios, dónde queda y la url de su página. No trae carta, precios ni horarios: no están publicados. Con locale=en, en inglés.',
    parametros: [{ nombre: 'locale', descripcion: 'Idioma de los textos: es (por defecto) o en', patron: '^(es|en)$', ejemplo: 'en' }],
    respuesta: { $ref: '#/components/schemas/Restaurante' },
  },
  {
    id: 'experimentos', ruta: '/api/experimentos', nombre: 'Experimentos del sitio',
    descripcion: 'Pruebas A/B que corre el sitio: la pregunta, sus variantes (la primera es la de siempre), el evento de la analítica que cuenta como éxito y desde cuándo. Es para quien mide el sitio, no para atender a un visitante.',
    parametros: [],
    respuesta: { type: 'array', items: { $ref: '#/components/schemas/Experimento' } },
  },
];

/** Las rutas de la API que cualquiera puede leer (todo lo demás bajo /api/ es del propio sitio). */
export const RUTAS_PUBLICAS: ReadonlySet<string> = new Set(FUENTES.map((f) => f.ruta));

const json = (schema: Esquema) => ({ 'application/json': { schema } });

/** El documento OpenAPI 3.1 de la API pública. */
export function documentoOpenApi(sitio: string = SITE) {
  const paths: Record<string, unknown> = {};
  for (const f of FUENTES) {
    paths[f.ruta] = {
      get: {
        operationId: f.id,
        summary: f.nombre,
        description: f.descripcion,
        parameters: f.parametros.map((p) => ({
          name: p.nombre, in: 'query', required: false, description: p.descripcion,
          schema: { type: 'string', pattern: p.patron }, ...(p.ejemplo ? { example: p.ejemplo } : {}),
        })),
        responses: {
          '200': { description: 'Los datos, al día', content: json(f.respuesta) },
          ...(f.puedeNoExistir ? { '404': { description: 'No existe un registro con ese slug', content: json({ $ref: '#/components/schemas/Error' }) } } : {}),
          '429': { description: 'Demasiadas consultas desde la misma dirección: esperar lo que diga Retry-After' },
        },
      },
    };
  }
  return {
    openapi: '3.1.1',
    info: {
      title: 'Varsana Eco Yoga Aldea — API pública',
      summary: 'Lo que el sitio de Varsana publica para agentes: eventos, pasadías, hospedaje, voluntariado y restaurante.',
      description: 'Ecoaldea en Granada, Cundinamarca (Colombia). Solo lectura, sin llave y sin datos personales. Precios en pesos colombianos (COP). Las respuestas son datos del sitio: reservar y pagar se hace en la página que indica cada url. Límite: 60 consultas por minuto por dirección.',
      version: VERSION_API,
      contact: { name: 'Varsana Eco Yoga Aldea', url: `${sitio}/contacto`, email: 'contacto@varsana.com' },
    },
    servers: [{ url: sitio }],
    // Sin llave: la lista vacía lo dice de forma que una máquina lo entienda.
    security: [],
    paths,
    components: { schemas: ESQUEMAS },
  };
}

/** El catálogo de APIs (RFC 9727): cada ruta, enlazada a su descripción, y la lista de rutas como `item`. */
export function catalogoDeApis(sitio: string = SITE) {
  const descripcion = [{ href: `${sitio}${RUTA_OPENAPI}`, type: TIPO_OPENAPI }];
  return {
    linkset: [
      { anchor: `${sitio}${RUTA_CATALOGO}`, item: FUENTES.map((f) => ({ href: `${sitio}${f.ruta}`, type: 'application/json', title: f.nombre })) },
      ...FUENTES.map((f) => ({ anchor: `${sitio}${f.ruta}`, 'service-desc': descripcion })),
    ],
  };
}

/** /llms.txt: el sitio en una página de texto para modelos (formato de llmstxt.org). */
export function llmsTxt(sitio: string = SITE): string {
  const paginas: [string, string, string][] = [
    ['Eventos y temazcales', '/events', 'próximos eventos con fecha, tarifas y reserva'],
    ['Pasadías', '/pasadias', 'planes de un día que se reservan para cualquier fecha'],
    ['Hospedaje', '/hospedaje', 'alojamientos de la aldea y zona de camping'],
    ['Voluntariado', '/voluntariado', 'programa de voluntariado y formulario para postularse'],
    ['Restaurante campestre', '/restaurante-campestre', 'cocina vegetariana con ingredientes de la huerta'],
    ['Experiencias', '/experiencias', 'temazcal, yoga, yoga terapéutico y huerta'],
    ['Nosotros', '/nosotros', 'la comunidad y su historia'],
    ['Aportes', '/donar', 'apoyar a la aldea con un aporte voluntario'],
    ['Contacto', '/contacto', 'cómo llegar, teléfono, correo y formulario'],
  ];
  return [
    '# Varsana Eco Yoga Aldea',
    '',
    '> Ecoaldea en Granada, Cundinamarca (Colombia), en el km 28 de la vía Silvania – Granada: eventos y temazcales, pasadías, hospedaje, voluntariado y restaurante vegetariano. Precios en pesos colombianos (COP). Sitio en español e inglés (las mismas rutas bajo /en).',
    '',
    'Para datos al día (fechas, tarifas, cupos) usa la API: es de solo lectura, no pide llave y responde JSON. Reservar y pagar se hace en la página de cada evento o pasadía, no por la API.',
    '',
    '## API',
    '',
    `- [Descripción OpenAPI](${sitio}${RUTA_OPENAPI}): todas las rutas, sus parámetros y lo que devuelven`,
    `- [Catálogo de APIs](${sitio}${RUTA_CATALOGO}): el catálogo del RFC 9727`,
    ...FUENTES.filter((f) => f.id !== 'experimentos').map((f) => `- [${f.nombre}](${sitio}${f.ruta}): ${f.descripcion.split('. ')[0]}`),
    '',
    '## Páginas',
    '',
    ...paginas.map(([nombre, ruta, nota]) => `- [${nombre}](${sitio}${ruta}): ${nota}`),
    '',
  ].join('\n');
}

/* ───────── quién lee la API: para saber si algún agente de fuera la usa ───────── */

const AGENTES: [RegExp, string][] = [
  [/GPTBot/i, 'GPTBot'], [/ChatGPT-User/i, 'ChatGPT'], [/OAI-SearchBot/i, 'OAI-SearchBot'],
  [/ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai/i, 'Claude'],
  [/PerplexityBot|Perplexity-User/i, 'Perplexity'],
  [/Google-Extended|GoogleOther|Googlebot|Gemini/i, 'Google'], [/bingbot|Copilot/i, 'Bing'],
  [/Applebot/i, 'Apple'], [/meta-externalagent|meta-externalfetcher|FacebookBot/i, 'Meta'], [/Amazonbot/i, 'Amazon'],
  [/MistralAI/i, 'Mistral'], [/DuckAssistBot/i, 'DuckDuckGo'], [/Bytespider/i, 'Bytespider'], [/CCBot/i, 'CCBot'],
];

/**
 * Qué agente pide, por su user-agent; null si no se cuenta: el complemento de Opsroom71 (ya lleva su propia cuenta) y
 * los navegadores (una persona mirando el JSON). Lo que no se reconoce es «otro».
 */
export function agenteDe(userAgent: string | null | undefined): string | null {
  const ua = userAgent ?? '';
  if (/Opsroom-SitioWeb/i.test(ua)) return null;
  const conocido = AGENTES.find(([re]) => re.test(ua));
  if (conocido) return conocido[1];
  if (/^Mozilla\//.test(ua) && !/bot|crawler|spider|agent/i.test(ua)) return null;
  return 'otro';
}

/** Nombre del evento de la analítica que cuenta una lectura de un agente de fuera. */
export const EVENTO_LECTURA = 'lectura-agente';
