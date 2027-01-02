import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SITIO_UMAMI, UMAMI, enviarEventoServidor, motivoDeDescarte, pantallaDeBot, reenviarEvento, reenviarGrabacion, reescribirGrabador, reescribirScript, servirScript, sesionSana } from '../src/lib/medicion';

const script = 'x;const e=`${(t||u.src.split("/").slice(0,-1).join("/")).replace(/\\/$/,"")}/api/send`,P=1;';
const evento = (payload: Record<string, unknown>, cab: Record<string, string> = {}) =>
  new Request('https://varsana.com/api/v/e', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': 'Navegador/1', 'cf-connecting-ip': '181.48.0.1', ...cab },
    body: JSON.stringify({ type: 'event', payload }),
  });

test('el script envía a /api/v/e y no a /api/send', () => {
  const r = reescribirScript(script)!;
  assert.match(r, /\}\/e`/);
  assert.doesNotMatch(r, /api\/send/);
  assert.equal(reescribirScript('otro script sin la ruta'), null);
});

test('si Umami cambia el script, responde 502 en vez de servirlo roto', async () => {
  const r = await servirScript(async () => new Response('nada que reescribir'));
  assert.equal(r.status, 502);
  const ok = await servirScript(async (url) => { assert.equal(url, `${UMAMI}/script.js`); return new Response(script); });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /\/e`/);
});

test('reenvía el evento de Varsana con la IP del visitante y el user-agent', async () => {
  let visto: { url: string; init: RequestInit } | undefined;
  const r = await reenviarEvento(evento({ website: SITIO_UMAMI, url: '/' }, { 'x-umami-cache': 'tok', 'true-client-ip': '6.6.6.6' }), async (url, init) => {
    visto = { url: String(url), init: init! };
    return new Response('{"cache":"x"}', { status: 200 });
  });
  assert.equal(r.status, 200);
  assert.equal(visto!.url, `${UMAMI}/api/send`);
  const h = new Headers(visto!.init.headers);
  assert.equal(h.get('true-client-ip'), '181.48.0.1', 'la IP sale de Cloudflare, no de lo que mande el navegador');
  assert.equal(h.get('user-agent'), 'Navegador/1');
  assert.equal(h.get('x-umami-cache'), 'tok');
  assert.equal(h.get('cookie'), null);
});

test('no es un relé abierto: otro sitio, otro tipo, cuerpo grande o no JSON se rechazan sin llamar a Umami', async () => {
  const nunca = async () => { throw new Error('no debía llamar a Umami'); };
  assert.equal((await reenviarEvento(evento({ website: 'otro-sitio' }), nunca)).status, 403);
  const tipo = new Request('https://varsana.com/api/v/e', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'x', payload: { website: SITIO_UMAMI } }) });
  assert.equal((await reenviarEvento(tipo, nunca)).status, 403);
  assert.equal((await reenviarEvento(evento({ website: SITIO_UMAMI, url: 'a'.repeat(20000) }), nunca)).status, 413);
  const texto = new Request('https://varsana.com/api/v/e', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' });
  assert.equal((await reenviarEvento(texto, nunca)).status, 415);
  const roto = new Request('https://varsana.com/api/v/e', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
  assert.equal((await reenviarEvento(roto, nunca)).status, 400);
});

test('si Umami no responde, 502 sin romper la página', async () => {
  const r = await reenviarEvento(evento({ website: SITIO_UMAMI }), async () => { throw new Error('caído'); });
  assert.equal(r.status, 502);
});

test('el layout carga el contador desde el propio dominio y la CSP ya no nombra a Umami', () => {
  const layout = readFileSync(new URL('../src/layouts/Layout.astro', import.meta.url), 'utf8');
  assert.match(layout, /src='\/api\/v\/p\.js' data-website-id='053d3a9c/);
  assert.doesNotMatch(layout, /src='https:\/\/umami-beta-livid/);
  const mw = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(mw, /umami-beta-livid/);
});

const conCf = (r: Request, cf: Record<string, unknown>) => Object.assign(r, { cf });

test('desde un centro de datos o un navegador sin interfaz no cuenta, y no se llama a Umami', async () => {
  const nunca = async () => { throw new Error('no debía llamar a Umami'); };
  const aws = conCf(evento({ website: SITIO_UMAMI, url: '/' }), { asn: 16509 });
  assert.equal(motivoDeDescarte(aws), 'centro de datos (AS16509)');
  const r = await reenviarEvento(aws, nunca);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { disabled: true }, 'el script deja de enviar en esa página');
  const headless = evento({ website: SITIO_UMAMI }, { 'user-agent': 'Mozilla/5.0 HeadlessChrome/131.0' });
  assert.equal(motivoDeDescarte(headless), 'navegador automatizado');
  assert.equal(motivoDeDescarte(conCf(evento({ website: SITIO_UMAMI }), { asn: 10620 })), null, 'Claro Colombia cuenta');
  assert.equal(motivoDeDescarte(evento({ website: SITIO_UMAMI }, { 'user-agent': 'Mozilla/5.0 (Linux; Android 13; CUBOT KINGKONG) Chrome/131' })), null, 'un celular CUBOT no es un bot');
});

test('un escritorio con pantalla 1280x1200 o cuadrada no cuenta; un monitor real y un celular sí', async () => {
  const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  assert.equal(pantallaDeBot('1280x1200', WINDOWS), true);
  assert.equal(pantallaDeBot('2000x2000', WINDOWS), true);
  for (const real of ['1920x1080', '1366x768', '1536x864', '1280x720', '1280x1024', '2560x1440', undefined, '', 'x']) assert.equal(pantallaDeBot(real, WINDOWS), false, String(real));
  assert.equal(pantallaDeBot('1280x1200', IPHONE), false, 'en un celular no se mira la pantalla');
  let llamadas = 0;
  const pedir = (async () => { llamadas++; return new Response('{}'); }) as typeof fetch;
  const bot = await reenviarEvento(evento({ website: SITIO_UMAMI, screen: '1280x1200' }, { 'user-agent': WINDOWS }), pedir);
  assert.deepEqual(await bot.json(), { disabled: true });
  assert.equal(llamadas, 0, 'no llega a Umami');
  await reenviarEvento(evento({ website: SITIO_UMAMI, screen: '1920x1080' }, { 'user-agent': WINDOWS }), pedir);
  assert.equal(llamadas, 1, 'un monitor real sí cuenta');
});

test('grabaciones: el grabador envía a /api/v/r y los trozos se reenvían a /api/record', async () => {
  assert.match(reescribirGrabador('a=`${h.replace(/\\/$/,"")}/api/record`,p=1')!, /\}\/r`/);
  assert.equal(reescribirGrabador('sin ruta'), null);
  let url = '';
  const trozo = new Request('https://varsana.com/api/v/r', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'Navegador/1', 'x-umami-cache': 'tok' }, body: JSON.stringify({ type: 'record', payload: { website: SITIO_UMAMI, events: [] } }) });
  const r = await reenviarGrabacion(trozo, async (u) => { url = String(u); return new Response('{"ok":true}'); });
  assert.equal(r.status, 200);
  assert.equal(url, `${UMAMI}/api/record`);
  const evento = new Request('https://varsana.com/api/v/r', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'event', payload: { website: SITIO_UMAMI } }) });
  assert.equal((await reenviarGrabacion(evento, async () => new Response(''))).status, 403, 'por /r solo pasan grabaciones');
});

test('el pago aprobado se manda desde el servidor en la sesión de quien compró, y nunca lanza', async () => {
  let visto: { url: string; init: RequestInit } | undefined;
  const ok = await enviarEventoServidor({ nombre: 'pago-aprobado', url: '/pago/exito', sesion: 'a.b.c', datos: { monto: 70000, 'exp_boton': 'b' } }, async (u, init) => { visto = { url: String(u), init: init! }; return new Response('{}'); });
  assert.equal(ok, true);
  assert.equal(visto!.url, `${UMAMI}/api/send`);
  const h = new Headers(visto!.init.headers);
  assert.equal(h.get('x-umami-cache'), 'a.b.c');
  assert.doesNotMatch(h.get('user-agent')!, /bot/i);
  const cuerpo = JSON.parse(String(visto!.init.body));
  assert.deepEqual(cuerpo.payload.data, { monto: 70000, exp_boton: 'b' });
  assert.equal(cuerpo.payload.name, 'pago-aprobado');
  assert.equal(await enviarEventoServidor({ nombre: 'x', url: '/' }, async () => { throw new Error('caído'); }), false);
  assert.equal(sesionSana('eyJ.eyJ.sig-_'), 'eyJ.eyJ.sig-_');
  assert.equal(sesionSana('<script>'), null);
  assert.equal(sesionSana(undefined), null);
});
