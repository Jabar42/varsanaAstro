import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { pricesText } from '../src/lib/agent-api';

const slug = 'volver-a-la-raiz-circulos-de-sanacion';
const load = (lang: string) => {
  const raw = readFileSync(new URL(`../src/content/events/${lang === 'en' ? 'en/' : ''}${slug}.mdoc`, import.meta.url), 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(match);
  return { data: parse(match[1]), body: match[2] };
};

for (const lang of ['es', 'en']) {
  test(`Volver a la raíz (${lang}): fecha, cupos y tarifas aprobados`, () => {
    const { data } = load(lang);
    assert.equal(String(data.event_start), '2026-12-20');
    assert.equal(data.stock_max, 40);
    assert.equal(data.destacado, true);
    assert.deepEqual(data.prices, [
      { label: 'General', amount: 180000 },
      { label: 'Pareja', amount: 175000, min_quantity: 2 },
    ]);
    assert.match(pricesText(data.prices), /2 personas: \$350\.000 COP/);
    assert.ok(existsSync(new URL(`../public${data.image}`, import.meta.url)));
  });

  test(`Volver a la raíz (${lang}): publicación sin transferencias ni captación manual de datos`, () => {
    const { body } = load(lang);
    assert.doesNotMatch(body, /amigom775559201|bre-b|321\s*453\s*8242|wa\.me|whatsapp|comprobante|cédula|payment receipt|identity document/i);
    assert.match(body, /8:30/);
    assert.match(body, /4:00/);
    assert.match(body, /40/);
    assert.match(body, /La Kiva/);
    assert.match(body, /lacto/);
  });
}
