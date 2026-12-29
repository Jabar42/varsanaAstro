/**
 * Traducciones al inglés del contenido (src/content/<colección>/en/<slug>.mdoc).
 *
 * Guardas:
 * - Cada entrada en español tiene su traducción, y no hay traducciones huérfanas.
 * - Todo campo que no es texto (precios, etiquetas de tarifa, fechas, cupos,
 *   imágenes, fotos, orden, destacado, teléfonos, URLs…) es idéntico entre ES y
 *   EN. Si cambia una imagen o un precio en español, este test falla hasta que
 *   se copie el mismo valor a la versión en inglés.
 * - El cuerpo conserva la misma estructura HTML y clases (solo cambia el texto).
 * - El texto en inglés no arrastra español (heurística) ni voseo.
 * - Pagos: el contentId y las URL usan el slug base, nunca `en/...`.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

const root = new URL('../src/content/', import.meta.url);
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Campos de texto que se traducen; el resto debe coincidir exactamente. */
const TEXT_FIELDS: Record<string, string[]> = {
  pasadias: ['title', 'description', 'duration', 'meeting_point', 'included_services', 'host_tagline'],
  events: ['title', 'description', 'host_tagline'],
  blog: ['title', 'description', 'author', 'tags'],
  nosotros: ['nombre', 'rol', 'descripcion', 'categorias', 'info_adicional'],
  hospedaje: ['nombre', 'descripcion', 'num_huespedes', 'noches', 'servicios_incluidos', 'check_in_out', 'ten_en_cuenta'],
};
const COLLECTIONS = Object.keys(TEXT_FIELDS);

type Doc = { data: Record<string, unknown>; body: string };

function load(file: URL): Doc {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  assert.ok(m, `sin frontmatter: ${file.pathname}`);
  return { data: (parse(m[1]) ?? {}) as Record<string, unknown>, body: m[2] };
}

const mdoc = (dir: URL) => existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mdoc')).sort() : [];

const pairs = COLLECTIONS.flatMap((collection) => {
  const base = new URL(`${collection}/`, root);
  return mdoc(base).map((file) => ({
    collection,
    slug: file.replace(/\.mdoc$/, ''),
    es: load(new URL(file, base)),
    enFile: new URL(`en/${file}`, base),
  }));
});

/** Etiquetas HTML con sus atributos, sin el texto ni los atributos traducibles. */
function structure(body: string): string[] {
  // Los enlaces internos pueden llevar el prefijo de idioma (/en/blog/... frente a /blog/...).
  return [...body.matchAll(/<\/?[a-z][a-z0-9]*\b[^>]*>/gi)].map((m) => m[0].replace(/\s(alt|title|aria-label)="[^"]*"/g, '').replace(/href="\/en\//g, 'href="/'));
}

/** Texto visible de una traducción: valores de texto del frontmatter + cuerpo sin etiquetas. */
function visibleText(collection: string, doc: Doc): string {
  const fields = TEXT_FIELDS[collection].flatMap((k) => {
    const v = doc.data[k];
    return Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)];
  });
  return [...fields, doc.body.replace(/<[^>]+>/g, ' ')].join('\n');
}

test('cada entrada en español tiene su traducción en <colección>/en/<slug>.mdoc', () => {
  assert.ok(pairs.length >= 27, `se esperaban al menos 27 entradas, hay ${pairs.length}`);
  const missing = pairs.filter((p) => !existsSync(p.enFile)).map((p) => `${p.collection}/${p.slug}`);
  assert.deepEqual(missing, []);
});

test('no hay traducciones huérfanas (sin original en español)', () => {
  for (const collection of COLLECTIONS) {
    const es = new Set(mdoc(new URL(`${collection}/`, root)));
    const orphans = mdoc(new URL(`${collection}/en/`, root)).filter((f) => !es.has(f));
    assert.deepEqual(orphans, [], collection);
  }
});

for (const { collection, slug, es, enFile } of pairs) {
  test(`${collection}/${slug}: misma ficha que el español salvo el texto`, () => {
    const en = load(enFile);
    assert.equal(en.data.locale, 'en', 'la traducción declara locale: en');
    assert.notEqual(es.data.locale, 'en', 'el original no es inglés');
    const text = new Set([...TEXT_FIELDS[collection], 'locale']);
    const keys = new Set([...Object.keys(es.data), ...Object.keys(en.data)]);
    for (const key of keys) {
      if (text.has(key)) continue;
      assert.deepEqual(en.data[key], es.data[key], `campo no textual distinto: ${key} (copiar el valor del español)`);
    }
    for (const key of TEXT_FIELDS[collection]) {
      if (key === 'host_tagline') continue; // solo existe en EN (el default del schema es español)
      assert.equal(key in en.data, key in es.data, `campo de texto ${key} presente en uno solo`);
      if (Array.isArray(es.data[key])) {
        assert.equal((en.data[key] as unknown[]).length, (es.data[key] as unknown[]).length, `${key}: mismo número de elementos`);
      }
    }
  });

  test(`${collection}/${slug}: etiquetas de tarifa idénticas (checkout las compara en español)`, () => {
    const en = load(enFile);
    const labels = (d: Doc) => ((d.data.prices ?? []) as { label: string }[]).map((p) => p.label);
    assert.deepEqual(labels(en), labels(es));
  });

  test(`${collection}/${slug}: el cuerpo conserva la estructura HTML y las clases`, () => {
    const en = load(enFile);
    assert.deepEqual(structure(en.body), structure(es.body));
    assert.ok(en.body.trim().length > 0);
  });

  test(`${collection}/${slug}: el inglés no arrastra español ni voseo`, () => {
    const text = visibleText(collection, load(enFile));
    // Frases típicas del español: en un texto inglés no deberían aparecer más
    // que en algún título citado (libros, nombres propios).
    for (const phrase of [' de la ', ' para ', ' con ', ' los ', ' las ', ' que ', ' del ', ' una ']) {
      const n = text.toLowerCase().split(phrase).length - 1;
      assert.ok(n <= 1, `"${phrase.trim()}" aparece ${n} veces`);
    }
    const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
    const spanish = new Set(['de', 'la', 'el', 'los', 'las', 'para', 'con', 'que', 'por', 'una', 'del', 'y', 'es', 'tu', 'nuestra', 'nuestro']);
    const hits = words.filter((w) => spanish.has(w)).length;
    assert.ok(hits <= Math.max(4, words.length * 0.02), `demasiadas palabras en español: ${hits}/${words.length}`);
    assert.doesNotMatch(text, /\b(vos|tenés|podés|querés|sabés|hacés|venís|sentís|reservá|escribinos|contactanos|vení|mirá)\b/i, 'voseo');
    assert.doesNotMatch(text, /[�ﬀ-ﬆ]/, 'ligadura rota');
  });
}

test('pagos y enlaces usan el slug base, nunca en/<slug>', () => {
  for (const page of ['src/pages/pasadias/[slug].astro', 'src/pages/events/[slug].astro']) {
    const src = read(page);
    assert.match(src, /getLocalizedEntry\(/, page);
    assert.match(src, /contentId=\{baseSlug\((pasadia|event)\)\}/, page);
    assert.doesNotMatch(src, /contentId=\{(pasadia|event)\.id\}/, page);
  }
  for (const page of ['src/pages/hospedaje/[slug].astro', 'src/pages/blog/[slug].astro', 'src/pages/nosotros/[slug].astro']) {
    assert.match(read(page), /getLocalizedEntry\(/, page);
  }
  const checkout = read('src/pages/api/checkout.ts');
  assert.match(checkout, /contentId\.includes\('\/'\)/, 'checkout rechaza ids de traducción');
  for (const file of ['src/pages/sitemap.xml.ts', 'src/pages/api/[collection].ts', 'src/pages/api/events.ts', 'src/pages/api/collections.ts']) {
    assert.match(read(file), /getSpanishCollection\(/, file);
  }
  assert.match(read('scripts/export-agent-knowledge.ts'), /locale \?\? 'es'\) === 'es'/);
  // Ningún listado enlaza con entry.id: siempre baseSlug().
  for (const file of ['src/lib/slider.ts', 'src/pages/index.astro', 'src/pages/events/index.astro', 'src/pages/pasadias/index.astro',
    'src/pages/blog/index.astro', 'src/pages/hospedaje.astro', 'src/pages/experiencias.astro', 'src/components/MemberCard.astro']) {
    const src = read(file);
    assert.doesNotMatch(src, /slug(=\{|: )\w+\.id\b/, file);
    assert.doesNotMatch(src, /\$\{(entry|member)\.id\}/, file);
  }
});

test('las etiquetas de tarifa se muestran traducidas en inglés', async () => {
  const { displayPriceLabel } = await import('../src/i18n/price-labels');
  assert.equal(displayPriceLabel('Pareja', 'en'), 'Couple');
  assert.equal(displayPriceLabel('Preventa', 'en'), 'Presale');
  assert.equal(displayPriceLabel('General', 'en'), 'General');
  assert.equal(displayPriceLabel('Pareja', 'es'), 'Pareja');
  assert.equal(displayPriceLabel('Cabaña · dos días', 'en'), 'Cabin · two days');
  assert.equal(displayPriceLabel('Ashram · un día', 'en'), 'Ashram · one day');
  assert.equal(displayPriceLabel('Otra', 'en'), 'Otra');
});
