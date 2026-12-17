import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SITIO_UMAMI, UMAMI, reenviarEvento, reescribirScript, servirScript } from '../src/lib/medicion';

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
