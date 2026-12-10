/** /api/events y /api/pasadias para agentes: enlace, tarifas legibles, texto limpio y cupos desde D1. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as agentApi from '../src/lib/agent-api';

function load(path: string, deps: Record<string, unknown>) {
  const exports: Record<string, unknown> = {};
  runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (n: string) => deps[n], Response, Request, URL, console: { error() {} } });
  return exports as { GET: (c: any) => Promise<Response> };
}

test('couple prices state the per-person amount and the total of the minimum', () => {
  assert.equal(
    agentApi.pricesText([{ label: 'General', amount: 230000 }, { label: 'Pareja', amount: 200000, min_quantity: 2 }]),
    'General: $230.000 COP · Pareja: $200.000 COP por persona desde 2 personas (2 personas: $400.000 COP)',
  );
  assert.equal(agentApi.pricesText([{ label: 'General', amount: 35000, min_quantity: 1 }]), 'General: $35.000 COP');
});

test('plain text keeps headings, paragraphs and list items without HTML', () => {
  const html = '<h3 class="x">Itinerario</h3><ul><li class="y"><span>•</span> <strong>7:00 a. m.</strong> – Yoga</li></ul><p>Trae &amp; comparte</p>';
  assert.equal(agentApi.plainText(html), 'Itinerario\n- 7:00 a. m. – Yoga\nTrae & comparte');
  assert.deepEqual(agentApi.pageUrls('events', 'x'), { url: 'https://varsana.com/events/x', url_en: 'https://varsana.com/en/events/x' });
});

const ev = (id: string, start: string, stock = 20) => ({
  id, body: '<p>Detalle</p>',
  data: { title: id, event_start: new Date(start), stock_max: stock, prices: [{ label: 'General', amount: 100 }] },
});

function harness(rows: { content_id: string; event_date: string; available: number }[] | 'fail') {
  const env = {
    DB: { prepare: () => ({ bind: () => ({
      all: async () => { if (rows === 'fail') throw new Error('D1 down'); return { results: rows }; },
    }) }) },
  };
  return load('../src/pages/api/events.ts', {
    'cloudflare:workers': { env },
    '@/src/lib/content-locale': { getSpanishCollection: async () => [ev('futuro', '2099-01-10'), ev('otro', '2099-02-01'), ev('pasado', '2000-01-01')] },
    '@/src/lib/agent-api': agentApi,
  });
}
const get = async (api: { GET: (c: any) => Promise<Response> }, qs = '') =>
  (await api.GET({ request: new Request(`https://varsana.com/api/events${qs}`) })).json() as Promise<any>;

test('events list adds url, tarifas_texto, detalle and cupos (no D1 row = stock_max)', async () => {
  const list = await get(harness([{ content_id: 'futuro', event_date: '2099-01-10', available: 14 }]));
  assert.deepEqual(list.map((e: any) => e.slug), ['futuro', 'otro']);
  assert.equal(list[0].url, 'https://varsana.com/events/futuro');
  assert.equal(list[0].tarifas_texto, 'General: $100 COP');
  assert.equal(list[0].detalle, 'Detalle');
  assert.equal(list[0].cupos_disponibles, 14);
  assert.equal(list[1].cupos_disponibles, 20);
  assert.ok(!('body' in list[0]));
});

test('a D1 row for another date does not count, and a D1 failure gives null instead of an error', async () => {
  const wrongDate = await get(harness([{ content_id: 'futuro', event_date: '2099-01-11', available: 1 }]));
  assert.equal(wrongDate[0].cupos_disponibles, 20);
  const failed = await get(harness('fail'));
  assert.equal(failed[0].cupos_disponibles, null);
  const detail = await get(harness([]), '?slug=futuro');
  assert.equal(detail.cupos_disponibles, 20);
  assert.equal(detail.body, '<p>Detalle</p>');
});

test('pasadías get the same fields and per-date availability; other collections are unchanged', () => {
  const src = readFileSync(new URL('../src/pages/api/[collection].ts', import.meta.url), 'utf8');
  assert.match(src, /if \(collection !== "pasadias"\) return \{\};/);
  assert.match(src, /content_type = 'pasadia' AND content_id = \? AND event_date = \?/);
  assert.match(src, /fecha debe ser AAAA-MM-DD/);
  // El script de notas del agente usa las mismas funciones.
  assert.match(readFileSync(new URL('./export-agent-knowledge.ts', import.meta.url), 'utf8'), /from '\.\.\/src\/lib\/agent-api'/);
});
