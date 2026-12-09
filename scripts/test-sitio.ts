/** Guardas de la auditoría del sitio (dic-2026): lo que se corrigió no debe volver. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = new URL('../', import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), 'utf8');
function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(join(root, dir))) {
    const p = join(dir, f);
    if (statSync(join(root, p)).isDirectory()) files(p, out);
    else if (/\.(astro|ts|tsx|mdoc|md)$/.test(f)) out.push(p);
  }
  return out;
}
const src = files('src');

test('no stock/placeholder photos in the site (picsum, unsplash, placeholder notes)', () => {
  const bad = src.filter((p) => /picsum\.photos|images\.unsplash|placehold\.co|via\.placeholder|reemplazar con imagen real|replace with real image/.test(read(p)));
  assert.deepEqual(bad, []);
  assert.doesNotMatch(read('src/pages/experiencias/yoga-terapeutico.astro'), /const IMG_\w+ = '';/);
});

test('the eco-village network shows the real partners, not invented villages', () => {
  const page = read('src/pages/red-eco-aldeas.astro');
  assert.match(page, /homePartners/);
  for (const invented of ['Aldea Solar', 'Tierra Viva', 'Casa Gaia', 'Semillas del Viento']) {
    assert.ok(!src.some((p) => read(p).includes(invented)), invented);
  }
});

test('no links to routes that do not exist, nor to the old WordPress', () => {
  for (const p of src) {
    const s = read(p);
    assert.doesNotMatch(s, /l\('\/agenda'\)|href="\/agenda"/, p);
    assert.doesNotMatch(s, /varsana\.com\/[a-z0-9-]+-varsana-ecoaldea-yoga-village/, p);
  }
});

test('neutral Spanish: no voseo in visible strings', () => {
  const voseo = /\b(Querés|querés|Consultá|consultá|Contactanos|contactanos|Escribinos|escribinos|podés|tenés|Verificá|intentá|Completá)\b/;
  const bad = src.filter((p) => !p.startsWith('scripts') && voseo.test(read(p).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')));
  assert.deepEqual(bad, []);
});

test('security headers on every Worker response and on static files', () => {
  const mw = read('src/middleware.ts');
  for (const h of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Permissions-Policy', 'Content-Security-Policy-Report-Only', 'X-Robots-Tag']) {
    assert.ok(mw.includes(h), h);
  }
  assert.match(mw, /www\.varsana\.com/);
  const headers = read('public/_headers');
  assert.match(headers, /Strict-Transport-Security/); assert.match(headers, /\/fonts\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
});

test('private change-request attachments are never served by the public images API', () => {
  assert.match(read('src/pages/api/images/[...key].ts'), /key\.startsWith\("change-requests\/"\)/);
});

test('sitemap: no «coming soon» pages, includes the garden', () => {
  const s = read('src/pages/sitemap.xml.ts');
  assert.doesNotMatch(s, /'\/experiencias\/cuevas'/);
  assert.match(s, /'\/experiencias\/huerta'/);
});

test('internal pages are not linked publicly; shop is out of the main nav while it is «coming soon»', () => {
  assert.doesNotMatch(read('src/components/Footer.astro'), /design-system/);
  assert.doesNotMatch(read('src/components/CategoryBar.astro'), /href: l\('\/tienda'\)/);
});

test('home has one h1; carousels can be paused; header WhatsApp has an accessible name', () => {
  assert.match(read('src/pages/index.astro'), /<h1 class="sr-only">/);
  assert.match(read('src/components/HeroBanner.astro'), /data-hero-toggle/);
  assert.match(read('src/components/SplitSection.astro'), /data-ss-toggle/);
  assert.match(read('src/components/Header.astro'), /aria-label="WhatsApp \+57 321 4538242"/);
  assert.match(read('src/layouts/Layout.astro'), /href="#contenido"/);
});

test('footer year is not hardcoded', () => {
  assert.doesNotMatch(read('src/i18n/translations.ts'), /© 2024/);
});

test('the nav does not pick items by position (a stale index broke every page in Dec 2026)', () => {
  assert.doesNotMatch(read('src/components/CategoryBar.astro'), /categories\[[1-9]\]/);
});

test('the Experiences menu links the garden, and hover backgrounds follow the rounded dropdown', () => {
  const bar = read('src/components/CategoryBar.astro');
  assert.match(bar, /\{ name: t\('nav\.garden'\), href: l\('\/experiencias\/huerta'\) \}/);
  assert.match(read('src/i18n/translations.ts'), /garden: 'Huerta'[\s\S]*garden: 'Garden'/);
  assert.equal((bar.match(/rounded-lg shadow-airbnb p-2 /g) ?? []).length, 3);
  assert.doesNotMatch(bar, /rounded-lg shadow-airbnb py-1/);
  assert.match(bar, /return `block px-4 py-2 rounded-md /);
});
