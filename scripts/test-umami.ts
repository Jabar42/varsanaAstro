import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { transform } from '@astrojs/compiler';

const layout = readFileSync(new URL('../src/layouts/Layout.astro', import.meta.url), 'utf8');

// El id ed874ce2-… que tuvo el sitio no existía en Umami: el sitio no registró visitas hasta el 2026-12-08.
// Opsroom (timer opsroom-umami@varsana) lee este mismo id; si cambia aquí, cambiar /etc/opsroom-umami/varsana.json.
test('Umami usa el sitio «Varsana Eco Aldea» y cuenta varsana.com (el tráfico real) y el worker', () => {
  assert.match(layout, /data-website-id='053d3a9c-261e-44c7-8137-af1cc1a0e82c'/);
  assert.match(layout, /data-domains='varsana\.com,www\.varsana\.com,varsana-co\.iaforchange\.workers\.dev'/);
  assert.doesNotMatch(layout, /ed874ce2-f14c-41ab-badb-0b7bc360bee7/);
});

test('el compilador conserva Umami como script clásico con su configuración, no como módulo', async () => {
  const compiled = await transform(layout, { filename: 'src/layouts/Layout.astro' });
  assert.ok(!compiled.scripts.some((script) => script.type === 'external' && script.src.includes('umami-beta-livid.vercel.app')),
    'Umami necesita document.currentScript: no se puede importar como módulo');
  assert.match(compiled.code, /data-website-id/);
  assert.match(compiled.code, /053d3a9c-261e-44c7-8137-af1cc1a0e82c/);
  assert.match(compiled.code, /data-domains/);
  assert.match(compiled.code, /data-before-send/);
  assert.match(compiled.code, /varsanaAntesDeEnviar/);
  assert.doesNotMatch(compiled.code, /data-exclude-search/, 'sin parámetros no hay campañas: los filtra analitica.js');
  assert.match(compiled.code, /\/analitica\.js/);
});
