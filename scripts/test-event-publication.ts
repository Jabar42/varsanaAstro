import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { pricesText } from '../src/lib/agent-api';

const root = new URL('../src/content/events/', import.meta.url);
const slug = 'temazcal-un-regalo-incomparable';
const manualPayment = /bre[\s-]?b|@amigom|wa\.me|whats?app|comprobante|c[eé]dula|transferencia|consignaci[oó]n|payment receipt|bank transfer|identity document/i;
const load = (name: string) => {
  const raw = readFileSync(new URL(name, root), 'utf8');
  const parts = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(parts, name);
  return { data: parse(parts[1]), body: parts[2] };
};

test('checkout: si falla el pago no propone un canal de cobro manual (ES/EN)', () => {
  const source = readFileSync(new URL('../src/components/BoldPaymentButton.tsx', import.meta.url), 'utf8');
  const messages = [...source.matchAll(/err_payment_unavailable: "([^"]+)"/g)].map(m => m[1]);
  assert.equal(messages.length, 2);
  for (const message of messages) assert.doesNotMatch(message, manualPayment);
  assert.match(messages[0], /únicamente en esta página/);
  assert.match(messages[1], /only on this website/);
});

for (const lang of ['es', 'en']) {
  test(`Temazcal regalo (${lang}): fecha, 20 cupos, foto y tarifas confirmadas`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${slug}.mdoc`);
    assert.equal(String(data.event_start), '2026-12-20');
    assert.equal(data.stock_max, 20);
    assert.deepEqual(data.prices, [
      { label: 'General', amount: 230000 },
      { label: 'Pareja', amount: 200000, min_quantity: 2 },
    ]);
    assert.match(pricesText(data.prices), /2 personas: \$400\.000 COP/);
    assert.equal(data.image, '/images/eventos/temazcal-un-regalo-incomparable-20261220.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    assert.ok(statSync(photo).size < 150000);
  });

  test(`Temazcal regalo (${lang}): horarios, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${slug}.mdoc`);
    for (const time of ['8:00', '9:00', '10:30', '11:30', '2:30', '3:30', '6:00']) assert.ok(body.includes(time), time);
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(body, /poder sanador|restaura el cuerpo|cura|heals the body|healing power/i);
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

for (const lang of ['es', 'en']) {
  const exhala = 'exhala-el-arte-de-soltar';
  test(`Exhala (${lang}): fecha, 40 cupos, foto y tarifas confirmadas`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${exhala}.mdoc`);
    assert.equal(String(data.event_start), '2026-12-26');
    assert.equal(data.event_end, undefined);
    assert.equal(data.stock_max, 40);
    assert.deepEqual(data.prices, [
      { label: 'General', amount: 350000 },
      { label: 'Pareja', amount: 275000, min_quantity: 2 },
    ]);
    assert.match(pricesText(data.prices), /2 personas: \$550\.000 COP/);
    assert.equal(data.image, '/images/eventos/exhala-el-arte-de-soltar-20261226.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    // Follaje muy denso: a 1200x1600 no baja de ~300 KB sin degradarse; presupuesto propio de portada.
    assert.ok(statSync(photo).size < 350000);
  });

  test(`Exhala (${lang}): horario confirmado, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${exhala}.mdoc`);
    for (const time of ['8:30', '4:00']) assert.ok(body.includes(time), time);
    assert.doesNotMatch(body, /6:00|8:00/);
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(body, /321|4538242/);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(body, /sidra|medicina|medicine/i);
    assert.match(body, /nidra/i);
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

for (const lang of ['es', 'en']) {
  const cierre = 'temazcal-cierre-de-ciclos';
  test(`Temazcal cierre de ciclos (${lang}): fecha, 20 cupos, foto y tarifas confirmadas`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${cierre}.mdoc`);
    assert.equal(String(data.event_start), '2026-12-27');
    assert.equal(data.event_end, undefined);
    assert.equal(data.stock_max, 20);
    assert.deepEqual(data.prices, [
      { label: 'General', amount: 230000 },
      { label: 'Pareja', amount: 200000, min_quantity: 2 },
    ]);
    assert.match(pricesText(data.prices), /2 personas: \$400\.000 COP/);
    assert.equal(data.image, '/images/eventos/temazcal-cierre-de-ciclos-20261227.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    assert.ok(statSync(photo).size < 150000);
  });

  test(`Temazcal cierre de ciclos (${lang}): horarios, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${cierre}.mdoc`);
    for (const time of ['8:00', '9:00', '10:30', '11:30', '2:30', '3:30', '6:00']) assert.ok(body.includes(time), time);
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(body, /321|4538242/);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(body, /fortuna|prosperidad|abundancia|fortune|prosperity|abundance/i);
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

for (const lang of ['es', 'en']) {
  const harijan = 'festival-de-harijan-maharaj';
  test(`Festival de Harijan Maharaj (${lang}): fechas, 100 cupos, foto y aportes confirmados`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${harijan}.mdoc`);
    assert.equal(String(data.event_start), '2027-01-16');
    assert.equal(String(data.event_end), '2027-01-17');
    // Convocatoria para devotos: no va en el carrusel del encabezado del inicio.
    assert.equal(data.destacado, false);
    // Ni en «Próximos eventos», ni en la lista, ni en el sitemap: solo por enlace directo.
    assert.equal(data.listado, false);
    assert.equal(data.stock_max, 100);
    // Aporte por persona y por día: dos entradas (ashram o cabaña); la cantidad es personas × días.
    assert.deepEqual(data.prices, [
      { label: 'Ashram · por día', amount: 35000 },
      { label: 'Cabaña · por día', amount: 65000 },
    ]);
    assert.equal(data.image, '/images/eventos/srila-harijan-maharaj-20270116.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    assert.ok(statSync(photo).size < 150000);
  });

  test(`Festival de Harijan Maharaj (${lang}): aportes, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${harijan}.mdoc`);
    for (const amount of lang === 'es' ? ['$35.000', '$65.000'] : ['$35,000', '$65,000']) assert.ok(body.includes(amount), amount);
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(body, /sanador|healer|healing/i);
    assert.match(body, lang === 'es' ? /Encuentro para devotos/ : /Gathering for devotees/);
    assert.match(body, lang === 'es' ? /una entrada por cada persona y por cada día/ : /one entry per person and per day/);
    assert.doesNotMatch(body, /\d{1,2}:\d{2}/, 'el mensaje no trae horarios: no se inventan');
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

for (const lang of ['es', 'en']) {
  const santo = 'festival-hindu-el-santo-sanador';
  test(`Festival hindú: el Santo Sanador (${lang}): fecha, 600 cupos, foto y tarifa confirmadas`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${santo}.mdoc`);
    assert.equal(String(data.event_start), '2027-01-17');
    assert.equal(data.event_end, undefined);
    // Abierto a todo público: listado y en el carrusel (a diferencia del encuentro para devotos).
    assert.equal(data.destacado, true);
    assert.equal(data.listado, undefined);
    assert.equal(data.stock_max, 600);
    assert.deepEqual(data.prices, [{ label: 'General', amount: 108000 }]);
    // La portada es la foto que antes llevaba el Festival de Harijan Maharaj.
    assert.equal(data.image, '/images/eventos/festival-hindu-el-santo-sanador-20270117.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    assert.ok(statSync(photo).size < 150000);
  });

  test(`Festival hindú: el Santo Sanador (${lang}): horarios, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${santo}.mdoc`);
    for (const time of ['8:00', '9:00', '10:30', '11:30', '2:00', '6:00']) assert.ok(body.includes(time), time);
    assert.ok(body.includes(lang === 'es' ? '$108.000' : '$108,000'));
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(body, /321|4538242/);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    // «Santo Sanador» es el nombre del festival; no se prometen curaciones.
    assert.doesNotMatch(body, /sanar|sanaci[oó]n|cura|heals|healing power|inquebrantable/i);
    assert.doesNotMatch(body, /Encuentro para devotos|Gathering for devotees/);
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

for (const lang of ['es', 'en']) {
  const constelacional = 'temazcal-constelacional-ritual-de-ano-nuevo';
  test(`Temazcal constelacional (${lang}): fecha, 40 cupos, foto y tarifas confirmadas`, () => {
    const { data } = load(`${lang === 'en' ? 'en/' : ''}${constelacional}.mdoc`);
    assert.equal(String(data.event_start), '2027-01-17');
    assert.equal(data.event_end, undefined);
    assert.equal(data.stock_max, 40);
    assert.deepEqual(data.prices, [
      { label: 'General', amount: 230000 },
      { label: 'Pareja', amount: 200000, min_quantity: 2 },
    ]);
    assert.match(pricesText(data.prices), /2 personas: \$400\.000 COP/);
    assert.equal(data.image, '/images/eventos/temazcal-constelacional-20270117.webp');
    const photo = new URL(`../public${data.image}`, import.meta.url);
    assert.ok(existsSync(photo));
    // Grupo numeroso en el agua con follaje: a 1200x1600 no baja de ~300 KB sin degradarse.
    assert.ok(statSync(photo).size < 350000);
  });

  test(`Temazcal constelacional (${lang}): horarios, reserva web y limpieza editorial`, () => {
    const { data, body } = load(`${lang === 'en' ? 'en/' : ''}${constelacional}.mdoc`);
    for (const time of ['8:00', '9:00', '10:30', '11:30', '2:00', '6:00']) assert.ok(body.includes(time), time);
    assert.doesNotMatch(body, manualPayment);
    assert.doesNotMatch(body, /321|4538242/);
    assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u);
    // Sin promesas de salud ni de fortuna: el mensaje hablaba de órganos, chakras y fortuna.
    assert.doesNotMatch(body, /[oó]rganos|chakras|fortuna|masaje|organs|fortune|massage|cura|heals/i);
    assert.match(body, lang === 'es' ? /reserva y el pago aquí, en la página/ : /booking and payment here on the website/);
  });
}

test('eventos no listados: fuera de listados, carrusel, sitemap y listas de la API; la ficha no se indexa', () => {
  const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['src/lib/events.ts', 'src/lib/slider.ts', 'src/pages/experiencias.astro', 'src/pages/sitemap.xml.ts',
    'src/pages/api/events.ts', 'src/pages/api/[collection].ts', 'scripts/export-agent-knowledge.ts']) {
    assert.match(src(f), /listado [!=]== false/, f);
  }
  assert.match(src('src/pages/events/[slug].astro'), /noindex=\{isPast \|\| listado === false\}/);
});

test('eventos vigentes ES/EN: sin emojis ni instrucciones de pago manual en el contenido', () => {
  const today = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
  for (const lang of ['', 'en/']) {
    for (const file of readdirSync(new URL(lang || '.', root)).filter(f => f.endsWith('.mdoc'))) {
      const { data, body } = load(`${lang}${file}`);
      if (String(data.event_end ?? data.event_start) < today) continue;
      assert.doesNotMatch(body, manualPayment, `${lang}${file}: pagos/datos por fuera del sitio`);
      assert.doesNotMatch(`${data.title} ${data.description} ${body}`, /\p{Extended_Pictographic}/u, `${lang}${file}: emojis`);
    }
  }
});
