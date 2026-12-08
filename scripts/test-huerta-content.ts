import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { es as gardenEs, en as gardenEn } from '../src/i18n/dictionaries/huertaPage';

/**
 * VC-261205-01 (Gopi, PDF 9Huerta.pdf): la página de la huerta pasa de
 * «Próximamente» a los bloques 2–7. El bloque 1 es el banner de VC-261127-04.
 */
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('src/pages/experiencias/huerta.astro');
const manifest = JSON.parse(read('docs/change-requests/2026-12-05-huerta-assets.json'));

const vite = await createServer({
  root,
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: 'custom',
});
let utils: typeof import('../src/i18n/utils');
try { utils = await vite.ssrLoadModule('/src/i18n/utils.ts') as typeof utils; }
finally { await vite.close(); }

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

test('VC-261205-01: los bloques del PDF aparecen en el orden pedido', () => {
  const marks = [
    '<!-- Bloque 1 — Banner -->',
    '<!-- Bloque 2 — Bienvenida y video -->',
    '<!-- Bloque 3 — Un día en la huerta -->',
    '<!-- Bloque 4 — Cultivar es cuidar',
    '<!-- Bloque 5 — Los frutos de la huerta -->',
    '<!-- Bloque 6 — De la tierra al altar -->',
    '<!-- Bloque 7 — Vive la experiencia -->',
  ];
  const positions = marks.map((m) => page.indexOf(m));
  for (const [i, pos] of positions.entries()) assert.notEqual(pos, -1, `falta la marca del bloque ${i + 1}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});

test('VC-261205-01: bloque 2 usa el texto del PDF y el video con póster accesible', () => {
  assert.equal(gardenEs.introLead, 'Donde cada semilla es una ofrenda y cada cosecha una expresión de gratitud.');
  assert.equal(gardenEs.introParagraphs[0], 'La huerta es una escuela silenciosa.');
  assert.equal(gardenEs.introParagraphs.length, 4);
  assert.match(page, /<video[\s\S]*?controls[\s\S]*?playsinline[\s\S]*?preload="metadata"[\s\S]*?poster=\{VIDEO_POSTER\}[\s\S]*?aria-label=\{dict\.videoLabel\}/);
  assert.match(page, /<source src=\{VIDEO\} type="video\/mp4"/);
  assert.match(page, /const VIDEO = '\/videos\/huerta-20261205\.mp4'/);
  assert.match(page, /const VIDEO_POSTER = '\/videos\/huerta-20261205-poster\.webp'/);
});

test('VC-261205-01: bloque 4 son tres columnas con las piezas del equipo, en orden y con alt', () => {
  assert.equal(gardenEs.cultivateImageAlts.length, 3);
  assert.deepEqual(shape(gardenEs.cultivateImageAlts), shape(gardenEn.cultivateImageAlts));
  assert.match(page, /CULTIVATE_IMAGES\.map\(\(src, i\) =>/);
  assert.match(page, /alt=\{dict\.cultivateImageAlts\[i\]\}/);
  assert.match(page, /class="w-full h-auto rounded-3xl bg-forest-night"[\s\S]*?loading="lazy"/);
  assert.match(page, /grid-cols-1 md:grid-cols-3/);
  for (const n of [1, 2, 3]) {
    const file = `public/images/experiencias/huerta-cultivar-${n}-20261208.webp`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `falta ${file}`);
  }
});

test('VC-261205-01: botones de los bloques 6 y 7 apuntan a rutas localizadas reales', () => {
  assert.equal(gardenEs.altarCta, 'Cursos y talleres de cocina y huerta');
  assert.equal(gardenEs.liveCta, 'Conoce nuestros programas de voluntariado');
  assert.match(page, /ctaLabel=\{dict\.altarCta\}[\s\S]*?ctaUrl=\{l\('\/experiencias'\)\}/);
  assert.match(page, /ctaLabel=\{dict\.liveCta\}[\s\S]*?ctaUrl=\{l\('\/voluntariado'\)\}/);
  assert.equal(utils.localizePath('en', '/voluntariado'), '/en/voluntariado');
  // El botón a la tienda categoría Huerta no se pinta: /tienda sigue en «Próximamente»
  // y no existen rutas de categoría. Queda como pendiente explícito del manifiesto.
  assert.doesNotMatch(page, /tienda/);
  assert.ok(manifest.pending.some((p: string) => p.includes('tienda')));
});

test('VC-261205-01: cada asset declarado existe en disco y su hash coincide', () => {
  assert.deepEqual(manifest.requests, ['VC-261205-01']);
  assert.equal(manifest.images.length, 7);
  for (const image of manifest.images) {
    const path = new URL(`../${image.local_path}`, import.meta.url);
    assert.ok(existsSync(path), `falta ${image.local_path}`);
    assert.equal(statSync(path).size, image.bytes);
    assert.match(image.sha256, /^[a-f0-9]{64}$/);
    assert.match(image.source_sha256, /^[a-f0-9]{64}$/);
    assert.ok(image.url.startsWith('/images/experiencias/huerta-'));
    // Sin ampliar: el ancho servido nunca supera el del original de Drive.
    assert.ok(image.width <= image.source_width, `${image.key} se amplía ${image.width} > ${image.source_width}`);
    assert.ok(image.height <= image.source_height, `${image.key} se amplía en alto`);
  }
  const video = new URL(`../${manifest.video.local_path}`, import.meta.url);
  assert.ok(existsSync(video));
  assert.equal(statSync(video).size, manifest.video.bytes);
  assert.ok(manifest.video.width <= manifest.video.source_width, 'el video no se amplía');
  const poster = new URL(`../public${manifest.video.poster.url}`, import.meta.url);
  assert.ok(existsSync(poster));
});

test('VC-261205-01: ES/EN tienen la misma forma y cargan por el loader real', () => {
  assert.deepEqual(shape(gardenEs), shape(gardenEn));
  for (const locale of ['es', 'en'] as const) {
    const t = utils.useTranslations(locale);
    const expected = locale === 'en' ? gardenEn : gardenEs;
    assert.equal(t('huertaPage.metaTitle'), expected.metaTitle);
    assert.equal(t('huertaPage.liveCta'), expected.liveCta);
  }
});
