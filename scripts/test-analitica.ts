import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// public/analitica.js en un navegador de mentira: lo justo para ver qué envía a Umami y qué recuerda del origen.
const codigo = readFileSync(new URL('../public/analitica.js', import.meta.url), 'utf8');

type Nodo = { tag: string; attrs: Record<string, string>; padre: Nodo | null };
function nodo(tag: string, attrs: Record<string, string> = {}, padre: Nodo | null = null): Nodo { return { tag, attrs, padre } }

function navegador({ url = 'https://varsana.com/', referrer = '', guardado = {} as Record<string, string>, ahora = Date.parse('2026-12-17T15:00:00Z'), webdriver = false, azar = 0.99 } = {}) {
  const enviados: [string, unknown][] = [];   // copiados como JSON: lo del contexto vm no es deepEqual a lo de aquí
  const escuchas: Record<string, ((e: any) => void)[]> = {};
  const almacen = new Map(Object.entries(guardado));
  const pagina = new URL(url);
  class Element {}
  const elemento = (n: Nodo): any => Object.assign(Object.create(Element.prototype), {
    getAttribute: (k: string) => n.attrs[k] ?? null,
    hasAttribute: (k: string) => k in n.attrs,
    closest(sel: string) {
      for (let x: Nodo | null = n; x; x = x.padre) {
        if (sel === 'header' || sel === 'footer') { if (x.tag === sel) return elemento(x); continue }
        if (sel === '[data-chat-toggle]') { if ('data-chat-toggle' in x.attrs) return elemento(x); continue }
        if (sel === '[data-tarjeta]') { if ('data-tarjeta' in x.attrs) return elemento(x); continue }
        if (sel === 'a[href]') { if (x.tag === 'a' && 'href' in x.attrs) return elemento(x); continue }
      }
      return null;
    },
  });
  let hay404 = false;
  let experimentos = '';
  const insertados: Record<string, string>[] = [];
  const window: any = {
    location: { href: pagina.href, hostname: pagina.hostname, pathname: pagina.pathname, search: pagina.search },
    document: {
      referrer,
      addEventListener: (t: string, f: any) => { (escuchas[`d:${t}`] ??= []).push(f) },
      querySelector: (s: string) => (s === '[data-pagina-no-encontrada]' && hay404 ? {}
        : s === 'meta[name="varsana-experimentos"]' && experimentos ? { getAttribute: () => experimentos } : null),
      createElement: () => { const attrs: Record<string, string> = {}; return { attrs, setAttribute: (k: string, v: string) => { attrs[k] = v }, set src(v: string) { attrs.src = v } } },
      head: { appendChild: (el: { attrs: Record<string, string> }) => insertados.push(el.attrs) },
    },
    navigator: { webdriver },
    Math: Object.assign(Object.create(Math), { random: () => azar }),
    addEventListener: (t: string, f: any) => { (escuchas[`w:${t}`] ??= []).push(f) },
    localStorage: { getItem: (k: string) => almacen.get(k) ?? null, setItem: (k: string, v: string) => almacen.set(k, v) },
    sessionStorage: (() => { const m = new Map(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) } })(),
    Element, URL, URLSearchParams, JSON, Date: class extends Date { constructor(...a: any[]) { super(...(a.length ? a : [ahora]) as []) } static now() { return ahora } },
  };
  window.window = window;
  runInNewContext(codigo, window);
  const conUmami = () => { window.umami = { track: (n: string, d: unknown) => enviados.push([n, JSON.parse(JSON.stringify(d))]) } };
  return {
    window, enviados, almacen, conUmami, insertados,
    experimentos(v: string) { experimentos = v },
    clic(n: Nodo) { for (const f of escuchas['d:click'] ?? []) f({ target: elemento(n) }) },
    cargar() { for (const f of escuchas['w:load'] ?? []) f({}) },
    pagina(es404: boolean) { hay404 = es404; for (const f of escuchas['d:astro:page-load'] ?? []) f({}) },
  };
}

test('a Umami solo le llegan los parámetros de campaña, nunca la orden de Bold ni lo que traiga la página de origen', () => {
  const { window } = navegador();
  const p = window.varsanaAntesDeEnviar('event', {
    url: 'https://varsana.com/pago/exito?bold-order-id=pasadia-1&utm_source=ig&utm_campaign=dic#x',
    referrer: 'https://l.instagram.com/?u=https%3A%2F%2Fvarsana.com&e=AT0abc',
  });
  assert.equal(p.url, 'https://varsana.com/pago/exito?utm_source=ig&utm_campaign=dic');
  assert.equal(p.referrer, 'https://l.instagram.com/');
  assert.equal(window.varsanaAntesDeEnviar('event', { url: 'https://varsana.com/', referrer: '' }).referrer, '', 'sin origen sigue vacío');
  assert.equal(window.varsanaAntesDeEnviar('event', null), null, 'lo que no entiende lo devuelve tal cual');
});

test('cada contacto cuenta con su página y zona; los enlaces internos no cuentan', () => {
  const b = navegador({ url: 'https://varsana.com/pasadias' });
  b.conUmami();
  const header = nodo('header'), footer = nodo('footer'), main = nodo('main');
  b.clic(nodo('span', {}, nodo('a', { href: 'https://wa.me/573214538242' }, header)));
  b.clic(nodo('a', { href: 'tel:+573214538242' }, footer));
  b.clic(nodo('a', { href: 'mailto:hola@varsana.com' }, main));
  b.clic(nodo('a', { href: 'https://www.instagram.com/varsana' }, footer));
  b.clic(nodo('a', { href: '/en/pasadias', hreflang: 'en' }, header));
  b.clic(nodo('a', { href: '/eventos' }, main));
  b.clic(nodo('a', { href: 'https://www.varsana.com/eventos' }, main));
  assert.deepEqual(b.enviados, [
    ['whatsapp', { pagina: '/pasadias', zona: 'encabezado' }],
    ['telefono', { pagina: '/pasadias', zona: 'pie' }],
    ['correo', { pagina: '/pasadias', zona: 'contenido' }],
    ['salida', { pagina: '/pasadias', zona: 'pie', destino: 'www.instagram.com' }],
    ['idioma', { pagina: '/pasadias', zona: 'encabezado', a: 'en' }],
  ]);
});

test('abrir el chat cuenta una vez por pestaña; lo de antes de cargar Umami se envía al cargar', () => {
  const b = navegador();
  const lanzador = nodo('button', { 'data-chat-toggle': '' });
  b.clic(nodo('svg', {}, lanzador));
  b.clic(lanzador);
  assert.deepEqual(b.enviados, [], 'Umami todavía no cargó');
  b.conUmami();
  b.cargar();
  assert.deepEqual(b.enviados, [['chat-abierto', { pagina: '/' }]]);
});

test('la 404 cuenta la dirección que falló, en cada navegación que llega a ella', () => {
  const b = navegador({ url: 'https://varsana.com/no-existe' });
  b.conUmami();
  b.pagina(false);
  b.pagina(true);
  assert.deepEqual(b.enviados, [['pagina-no-encontrada', { ruta: '/no-existe' }]]);
});

test('el origen: campaña, sitio que enlaza o directo; directo no pisa uno anterior y vence a los 30 días', () => {
  const ig = navegador({ url: 'https://varsana.com/pasadias?utm_source=instagram&utm_medium=bio&utm_campaign=diciembre' });
  assert.equal(ig.window.varsanaAnalitica.origen(), 'instagram / bio · campaña «diciembre» · entró por /pasadias · 2026-12-17');

  const google = navegador({ url: 'https://varsana.com/eventos', referrer: 'https://www.google.com/search?q=varsana' });
  assert.match(google.window.varsanaAnalitica.origen(), /^Google · entró por \/eventos · /);

  const guardado = Object.fromEntries(google.almacen);
  const directo = navegador({ url: 'https://varsana.com/', guardado, ahora: Date.parse('2026-12-20T15:00:00Z') });
  assert.match(directo.window.varsanaAnalitica.origen(), /^Google · entró por \/eventos/, 'entrar directo no borra Google');
  const deBold = navegador({ url: 'https://varsana.com/pago/exito', referrer: 'https://checkout.bold.co/x', guardado });
  assert.match(deBold.window.varsanaAnalitica.origen(), /^Google/, 'volver de Bold no es una llegada');
  const interno = navegador({ url: 'https://varsana.com/eventos', referrer: 'https://www.varsana.com/', guardado });
  assert.match(interno.window.varsanaAnalitica.origen(), /^Google/);

  const vencido = navegador({ url: 'https://varsana.com/', guardado, ahora: Date.parse('2027-01-30T15:00:00Z') });
  assert.match(vencido.window.varsanaAnalitica.origen(), /^Directo \(sin sitio de origen\) · entró por \/ · /);

  const otro = navegador({ url: 'https://varsana.com/', referrer: 'https://blog.ejemplo.org/post?id=9' });
  assert.match(otro.window.varsanaAnalitica.origen(), /^blog\.ejemplo\.org · /, 'un sitio desconocido va por su nombre, sin la dirección');
});

test('experimentos: una exposición por sesión, la variante en la primera conversión de cada tipo y en el pago', () => {
  const b = navegador({ url: 'https://varsana.com/pasadias' });
  b.conUmami();
  b.pagina(false);
  assert.deepEqual(b.enviados, [], 'sin experimentos en la página no se cuenta nada');
  b.experimentos('boton-pasadias~quiero-ir');
  b.pagina(false);
  b.pagina(false);
  assert.deepEqual(b.enviados, [['experimento', { 'exp_boton-pasadias': 'quiero-ir' }]], 'una vez por sesión');
  const primera = b.window.varsanaAntesDeEnviar('event', { url: 'https://varsana.com/pasadias', name: 'checkout', data: { monto: 1 } });
  assert.deepEqual(JSON.parse(JSON.stringify(primera.data)), { monto: 1, 'exp_boton-pasadias': 'quiero-ir' });
  const segunda = b.window.varsanaAntesDeEnviar('event', { url: 'https://varsana.com/pasadias', name: 'checkout', data: { monto: 1 } });
  assert.deepEqual(JSON.parse(JSON.stringify(segunda.data)), { monto: 1 }, 'la conversión cuenta una vez por sesión');
  const vista = b.window.varsanaAntesDeEnviar('event', { url: 'https://varsana.com/pasadias' });
  assert.equal(vista.data, undefined, 'las páginas vistas no llevan variante');
  assert.equal(b.window.varsanaAnalitica.experimentos(), 'boton-pasadias~quiero-ir');
});

test('un navegador automatizado no envía nada a Umami ni graba', () => {
  const b = navegador({ webdriver: true, azar: 0 });
  assert.equal(b.window.varsanaAntesDeEnviar('event', { url: 'https://varsana.com/' }), null);
  b.pagina(false);
  assert.deepEqual(b.insertados, []);
});

test('grabación: se decide una vez por sesión y no se graba fuera de producción', () => {
  const si = navegador({ azar: 0.1 });
  si.pagina(false);
  si.pagina(false);
  assert.equal(si.insertados.length, 1, 'un solo grabador aunque se navegue');
  assert.equal(si.insertados[0].src, '/api/v/g.js');
  assert.equal(si.insertados[0]['data-mask-level'], 'moderate');
  assert.equal(si.insertados[0]['data-block-selector'], '[data-no-grabar]');
  const no = navegador({ azar: 0.9 });
  no.pagina(false);
  assert.deepEqual(no.insertados, []);
  const local = navegador({ url: 'http://localhost:4321/', azar: 0 });
  local.pagina(false);
  assert.deepEqual(local.insertados, []);
});

test('abrir una tarjeta de evento cuenta «abrir-evento» con su id (la meta de «precio-pareja»)', () => {
  const b = navegador({ url: 'https://varsana.com/events' });
  b.conUmami();
  b.clic(nodo('p', {}, nodo('a', { href: '/events/exhala', 'data-tarjeta': 'evento', 'data-tarjeta-id': 'exhala' })));
  assert.deepEqual(b.enviados, [['abrir-evento', { id: 'exhala', pagina: '/events' }]]);
});
