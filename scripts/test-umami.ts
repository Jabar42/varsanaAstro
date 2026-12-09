import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const layout = readFileSync(new URL('../src/layouts/Layout.astro', import.meta.url), 'utf8');

// El id ed874ce2-… que tuvo el sitio no existía en Umami: el sitio no registró visitas hasta el 2026-12-08.
// Opsroom (timer opsroom-umami@varsana) lee este mismo id; si cambia aquí, cambiar /etc/opsroom-umami/varsana.json.
test('Umami usa el sitio «Varsana Eco Aldea» y cuenta varsana.com (el tráfico real) y el worker', () => {
  assert.match(layout, /data-website-id='053d3a9c-261e-44c7-8137-af1cc1a0e82c'/);
  assert.match(layout, /data-domains='varsana\.com,www\.varsana\.com,varsana-co\.iaforchange\.workers\.dev'/);
  assert.doesNotMatch(layout, /ed874ce2-f14c-41ab-badb-0b7bc360bee7/);
});
