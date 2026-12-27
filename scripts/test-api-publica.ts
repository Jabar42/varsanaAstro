/**
 * La API pública en estándares abiertos: el documento OpenAPI, el catálogo de APIs (RFC 9727), robots.txt y llms.txt
 * salen de una sola lista (src/lib/api-publica.ts), y lo que responde cada ruta cumple el esquema que declara.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as agentApi from '../src/lib/agent-api';
import {
  FUENTES, LINK_CATALOGO, PERFIL_CATALOGO, RUTAS_PUBLICAS, RUTA_CATALOGO, RUTA_OPENAPI, TIPO_CATALOGO, TIPO_OPENAPI,
  agenteDe, catalogoDeApis, documentoOpenApi, llmsTxt,
} from '../src/lib/api-publica';
import { EXPERIMENTOS, manifiesto } from '../src/lib/experimentos';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const doc = documentoOpenApi() as any;

/** Validador del subconjunto de JSON Schema que usa el documento: type, required, properties, items, oneOf, $ref, pattern, minItems. */
function errores(valor: unknown, esquema: any, donde = '$'): string[] {
  if (esquema.$ref) return errores(valor, doc.components.schemas[esquema.$ref.split('/').pop()], donde);
  if (esquema.oneOf) {
    const ok = esquema.oneOf.filter((e: any) => errores(valor, e, donde).length === 0).length;
    return ok === 1 ? [] : [`${donde}: cumple ${ok} de las opciones de oneOf`];
  }
  const tipo = valor === null ? 'null' : Array.isArray(valor) ? 'array' : Number.isInteger(valor) ? 'integer' : typeof valor;
  const tipos = ([] as string[]).concat(esquema.type ?? []);
  if (tipos.length && !tipos.includes(tipo) && !(tipo === 'integer' && tipos.includes('number'))) return [`${donde}: es ${tipo}, se esperaba ${tipos.join(' o ')}`];
  const out: string[] = [];
  if (tipo === 'object') {
    for (const k of esquema.required ?? []) if (!(k in (valor as object))) out.push(`${donde}: falta «${k}»`);
    for (const [k, e] of Object.entries(esquema.properties ?? {})) if (k in (valor as object)) out.push(...errores((valor as any)[k], e, `${donde}.${k}`));
  }
  if (tipo === 'array') {
    if (esquema.minItems && (valor as unknown[]).length < esquema.minItems) out.push(`${donde}: menos de ${esquema.minItems}`);
    (valor as unknown[]).forEach((v, i) => out.push(...errores(v, esquema.items ?? {}, `${donde}[${i}]`)));
  }
  if (tipo === 'string' && esquema.pattern && !new RegExp(esquema.pattern).test(valor as string)) out.push(`${donde}: no cumple ${esquema.pattern}`);
  return out;
}
const respuestaDe = (id: string) => {
  const op = Object.values(doc.paths).map((p: any) => p.get).find((o: any) => o.operationId === id);
  return op.responses['200'].content['application/json'].schema;
};
const cumple = (id: string, valor: unknown) => assert.deepEqual(errores(JSON.parse(JSON.stringify(valor)), respuestaDe(id)), [], id);

function load(path: string, deps: Record<string, unknown>) {
  const exports: Record<string, unknown> = {};
  runInNewContext(ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (n: string) => deps[n], Response, Request, URL, Set, console: { error() {} } });
  return exports as { GET: (c: any) => Promise<Response> };
}

test('el documento OpenAPI 3.1 describe cada fuente: una operación GET con id, resumen, parámetros de consulta y respuesta', () => {
  assert.match(doc.openapi, /^3\.1\.\d+$/);
  assert.ok(doc.info.title && doc.info.version && doc.info.description);
  assert.deepEqual(doc.servers, [{ url: 'https://varsana.com' }]);
  assert.deepEqual(doc.security, [], 'sin llave');
  assert.deepEqual(Object.keys(doc.paths), FUENTES.map((f) => f.ruta));
  const ids = new Set<string>();
  for (const f of FUENTES) {
    const ops = doc.paths[f.ruta];
    assert.deepEqual(Object.keys(ops), ['get'], `${f.ruta}: solo lectura`);
    const op = ops.get;
    assert.match(op.operationId, /^[a-z][a-z0-9-]{0,39}$/);
    assert.ok(!ids.has(op.operationId)); ids.add(op.operationId);
    assert.ok(op.summary && op.description, f.id);
    for (const p of op.parameters) {
      assert.equal(p.in, 'query'); assert.equal(p.required, false);
      assert.equal(p.schema.type, 'string'); assert.doesNotThrow(() => new RegExp(p.schema.pattern));
      if (p.example) assert.match(p.example, new RegExp(p.schema.pattern));
    }
    assert.ok(op.responses['200'].content['application/json'].schema, f.id);
    assert.ok(op.responses['429']);
  }
  // toda referencia apunta a un esquema que existe
  for (const ref of JSON.stringify(doc).match(/#\/components\/schemas\/\w+/g) ?? []) assert.ok(doc.components.schemas[ref.split('/').pop()!], ref);
});

test('los ids de las fuentes que ya usan los agentes no cambian', () => {
  assert.deepEqual(FUENTES.slice(0, 3).map((f) => [f.id, f.ruta]), [['eventos', '/api/events'], ['pasadias', '/api/pasadias'], ['voluntariado', '/api/voluntariado']]);
});

test('toda ruta declarada existe en el sitio', () => {
  for (const f of FUENTES) {
    const nombre = f.ruta.replace('/api/', '');
    assert.ok(existsSync(new URL(`../src/pages/api/${nombre}.ts`, import.meta.url)) || /PUBLIC_COLLECTIONS = new Set\(\[[^\]]*"/.test(read('src/pages/api/[collection].ts')) && read('src/pages/api/[collection].ts').includes(`"${nombre}"`), f.ruta);
  }
  assert.ok(existsSync(new URL('../src/pages/openapi.json.ts', import.meta.url)));
  assert.ok(existsSync(new URL('../src/pages/.well-known/api-catalog.ts', import.meta.url)));
  assert.ok(existsSync(new URL('../src/pages/llms.txt.ts', import.meta.url)));
});

test('el catálogo de APIs (RFC 9727) es un Linkset que lleva a cada ruta y a su descripción', () => {
  assert.equal(RUTA_CATALOGO, '/.well-known/api-catalog');
  assert.equal(TIPO_CATALOGO, `application/linkset+json; profile="${PERFIL_CATALOGO}"`);
  assert.equal(PERFIL_CATALOGO, 'https://www.rfc-editor.org/info/rfc9727');
  assert.equal(LINK_CATALOGO, '</.well-known/api-catalog>; rel="api-catalog"');
  const { linkset } = catalogoDeApis();
  assert.deepEqual(linkset[0].anchor, 'https://varsana.com/.well-known/api-catalog');
  assert.deepEqual((linkset[0] as any).item.map((i: any) => i.href), FUENTES.map((f) => `https://varsana.com${f.ruta}`));
  for (const f of FUENTES) {
    const ctx = linkset.find((c: any) => c.anchor === `https://varsana.com${f.ruta}`) as any;
    assert.deepEqual(ctx['service-desc'], [{ href: `https://varsana.com${RUTA_OPENAPI}`, type: TIPO_OPENAPI }]);
  }
  const ruta = read('src/pages/.well-known/api-catalog.ts');
  assert.match(ruta, /export const HEAD/); assert.match(ruta, /Link: LINK_CATALOGO/);
});

test('robots.txt permite cada ruta pública y mantiene cerrado el resto de /api/', () => {
  const lineas = read('public/robots.txt').split('\n').map((l) => l.trim());
  /** RFC 9309: gana la regla que coincide con más octetos; en empate, Allow. */
  const permitido = (ruta: string) => {
    let mejor = { largo: -1, permite: true };
    for (const l of lineas) {
      const m = /^(Allow|Disallow):\s*(\S+)/.exec(l);
      if (!m || !ruta.startsWith(m[2])) continue;
      if (m[2].length > mejor.largo || (m[2].length === mejor.largo && m[1] === 'Allow')) mejor = { largo: m[2].length, permite: m[1] === 'Allow' };
    }
    return mejor.permite;
  };
  for (const ruta of RUTAS_PUBLICAS) assert.equal(permitido(ruta), true, ruta);
  for (const ruta of ['/api/checkout', '/api/contact', '/api/reservas', '/api/change-requests', '/api/order-status', '/api/images/x.webp', '/pago/exito']) assert.equal(permitido(ruta), false, ruta);
  for (const ruta of ['/', '/events', '/openapi.json', '/llms.txt', '/.well-known/api-catalog']) assert.equal(permitido(ruta), true, ruta);
});

test('el middleware limita por IP, no indexa la API, anuncia el catálogo y no pone cookies en /.well-known', () => {
  const mw = read('src/middleware.ts');
  assert.match(mw, /withinRateLimit\('API_LIMITER'/); assert.match(mw, /status: 429/); assert.match(mw, /'Retry-After': '60'/);
  assert.match(mw, /RUTAS_PUBLICAS\.has\(pathname\)\) set\('X-Robots-Tag', 'noindex'\)/);
  assert.match(mw, /set\('Link', LINK_CATALOGO\)/);
  assert.match(mw, /pathname\.startsWith\('\/\.well-known\/'\)/);
  assert.match(read('wrangler.jsonc'), /"name": "API_LIMITER", "namespace_id": "4105", "simple": \{ "limit": 60, "period": 60 \}/);
});

test('contrato: lo que responde cada ruta cumple el esquema que declara', async () => {
  const ev = (id: string, start: string) => ({ id, body: '<p>Detalle</p>', data: { title: id, event_start: new Date(start), stock_max: 20, prices: [{ label: 'General', amount: 100 }] } });
  const d1 = (rows: unknown[] | 'fail') => ({ DB: { prepare: () => ({ bind: () => ({
    all: async () => { if (rows === 'fail') throw new Error('D1'); return { results: rows }; },
    first: async () => { if (rows === 'fail') throw new Error('D1'); return (rows as unknown[])[0] ?? null; },
  }) }) } });
  const eventos = (rows: unknown[] | 'fail') => load('src/pages/api/events.ts', {
    'cloudflare:workers': { env: d1(rows) },
    '@/src/lib/content-locale': { getSpanishCollection: async () => [ev('futuro', '2099-01-10'), ev('otro', '2099-02-01')] },
    '@/src/lib/agent-api': agentApi,
  });
  const pedir = async (api: { GET: (c: any) => Promise<Response> }, url: string, params: Record<string, string> = {}) =>
    (await api.GET({ request: new Request(`https://varsana.com${url}`), params })).json();
  cumple('eventos', await pedir(eventos([{ content_id: 'futuro', event_date: '2099-01-10', available: 14 }]), '/api/events'));
  cumple('eventos', await pedir(eventos([]), '/api/events?slug=futuro'));
  cumple('eventos', await pedir(eventos('fail'), '/api/events'));   // sin D1: cupos null, sigue cumpliendo
  cumple('eventos', []);                                             // sin eventos próximos

  const coleccion = (rows: unknown[]) => load('src/pages/api/[collection].ts', {
    'cloudflare:workers': { env: d1(rows) },
    '@/src/lib/content-locale': { getSpanishCollection: async (c: string) => (c === 'pasadias'
      ? [{ id: 'basico', body: '<p>Recorrido</p>', data: { title: 'Básico', duration: '5 horas', stock_max: 20, prices: [{ label: 'General', amount: 35000 }] } }]
      : [{ id: 'bhumi', body: '', data: { nombre: 'Bhumi', descripcion: 'Refugio', valor_por_persona_noche: '$140,000', servicios_incluidos: ['Desayuno'] } }]) },
    '@/src/lib/agent-api': agentApi,
  });
  cumple('pasadias', await pedir(coleccion([]), '/api/pasadias', { collection: 'pasadias' }));
  const dia = await pedir(coleccion([{ available: 17 }]), '/api/pasadias?slug=basico&fecha=2099-01-15', { collection: 'pasadias' }) as any;
  assert.equal(dia.cupos_disponibles, 17); cumple('pasadias', dia);
  const alojamientos = await pedir(coleccion([]), '/api/hospedaje', { collection: 'hospedaje' }) as any;
  assert.equal(alojamientos[0].url, 'https://varsana.com/hospedaje/bhumi'); cumple('hospedaje', alojamientos);
  cumple('hospedaje', await pedir(coleccion([]), '/api/hospedaje?slug=bhumi', { collection: 'hospedaje' }));

  const { programa } = await import('../src/pages/api/voluntariado');
  cumple('voluntariado', programa('es')); cumple('voluntariado', programa('en'));
  const { restaurante } = await import('../src/pages/api/restaurante');
  cumple('restaurante', restaurante('es')); cumple('restaurante', restaurante('en'));
  assert.equal(restaurante('en').nombre, 'Country Restaurant');
  cumple('experimentos', manifiesto(EXPERIMENTOS));
  // y el validador sí rechaza lo que no cumple
  assert.ok(errores([{ slug: 'x' }], respuestaDe('eventos')).length > 0);
  assert.ok(errores({ nombre: 1 }, respuestaDe('restaurante')).length > 0);
});

test('mientras exista, /.well-known/opsroom.json (formato anterior) dice lo mismo que el documento OpenAPI', { skip: !existsSync(new URL('../public/.well-known/opsroom.json', import.meta.url)) }, () => {
  const viejo = JSON.parse(read('public/.well-known/opsroom.json'));
  for (const f of viejo.fuentes) {
    const op = doc.paths[f.ruta]?.get;
    assert.equal(op?.operationId, f.id, f.id);
    assert.deepEqual(Object.fromEntries(op.parameters.map((p: any) => [p.name, p.schema.pattern])), Object.fromEntries(Object.entries(f.parametros ?? {}).map(([n, p]: [string, any]) => [n, p.patron])));
  }
});

test('llms.txt: título, resumen y enlaces a la descripción y a las rutas (sin los experimentos)', () => {
  const t = llmsTxt();
  assert.match(t, /^# Varsana Eco Yoga Aldea\n\n> /);
  assert.match(t, /\[Descripción OpenAPI\]\(https:\/\/varsana\.com\/openapi\.json\)/);
  for (const f of FUENTES.filter((x) => x.id !== 'experimentos')) assert.ok(t.includes(`(https://varsana.com${f.ruta})`), f.ruta);
  assert.ok(!t.includes('/api/experimentos'));
});

test('quién lee la API: agentes de IA por su nombre, lo desconocido como «otro», y no cuentan Opsroom71 ni los navegadores', () => {
  assert.equal(agenteDe('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)'), 'GPTBot');
  assert.equal(agenteDe('Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)'), 'Claude');
  assert.equal(agenteDe('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot'), 'ChatGPT');
  assert.equal(agenteDe('PerplexityBot/1.0'), 'Perplexity');
  assert.equal(agenteDe('python-requests/2.32'), 'otro');
  assert.equal(agenteDe(''), 'otro');
  assert.equal(agenteDe(null), 'otro');
  assert.equal(agenteDe('Opsroom-SitioWeb/0.5 (catálogo del sitio para los agentes)'), null);
  assert.equal(agenteDe('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'), null);
  const mw = read('src/middleware.ts');
  assert.match(mw, /nombre: EVENTO_LECTURA/); assert.match(mw, /waitUntil\(envio\)/);
});
