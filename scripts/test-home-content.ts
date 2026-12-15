import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { es as heroEs, en as heroEn } from '../src/i18n/dictionaries/hero';
import { translations } from '../src/i18n/translations';
import { es, en } from '../src/i18n/dictionaries/homeRequest';
import { homePartners } from '../src/lib/home-partners';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const partners = read('src/components/PartnerLogos.astro');
const manifest = JSON.parse(read('docs/change-requests/2026-11-29-inicio-assets.json'));

test('VC-261129-01: short approved welcome in both languages', () => {
  assert.equal(heroEs.slides.bienvenida.description, 'Ingreso gratuito a las conferencias y meditaciones.');
  assert.equal(heroEn.slides.bienvenida.description, 'Free admission to talks and meditations.');
});
test('video CTA changes intent and destination without removing the history hero slide', () => {
  assert.equal(translations.es.home.aboutCta, 'Ver experiencias');
  assert.equal(translations.en.home.aboutCta, 'See experiences');
  assert.match(home, /ctaLabel=\{t\('home.aboutCta'\)\}\s+ctaUrl=\{l\('\/experiencias'\)\}/);
  assert.match(read('src/components/HeroBanner.astro'), /url: l\('\/nuestra-historia'\)/);
});
test('only the garden discovery card remains, not the duplicate split banner', () => {
  assert.match(home, /key: 'huerta', href: l\('\/experiencias\/huerta'\)/);
  assert.doesNotMatch(home, /home.huertaTitle|home.huertaText|home.huertaCta|1785287604008/);
});
test('closing uses approved exact copy, photo and direct guide contact in ES/EN', () => {
  assert.equal(translations.es.home.ctaFinalTitle, '¿Quieres conocer Varsana?');
  assert.equal(translations.es.home.ctaFinalText, 'Ven a pasar el día o quédate el fin de semana. Yoga, meditación, huerta, cocina y actividades con fechas programadas.');
  assert.equal(translations.es.home.ctaContact, 'Hablar con un guía');
  assert.equal(translations.en.home.ctaContact, 'Talk to a guide');
  assert.match(home, /src="\/images\/inicio\/comunidad-varsana-20261129.webp"/);
  assert.match(home, /href="https:\/\/wa.me\/573214538242"/);
  assert.match(home, /<h2 id="visitar-varsana"/);
  assert.deepEqual(Object.keys(es), Object.keys(en));
});
test('partner slider comes below closing; native scroll, controls, no autoplay and cleanup', () => {
  assert.ok(home.indexOf('<PartnerLogos />') > home.indexOf('home.ctaContact'));
  assert.equal(homePartners.length, 9);
  assert.equal(new Set(homePartners.map(x => x.name)).size, 9);
  assert.match(partners, /overflow-x: auto/);
  assert.match(partners, /scroll-snap-type: x mandatory/);
  assert.match(partners, /tabindex="0"/);
  assert.match(partners, /astro:before-swap/);
  assert.match(partners, /prefers-reduced-motion/);
  assert.doesNotMatch(partners, /setInterval|autoplay/);
});
test('partner logos link to the sites Gopi sent (VC-261209-01), only https and opening safely', () => {
  const linked = homePartners.filter((x): x is typeof x & { url: string } => 'url' in x);
  assert.deepEqual(linked.map(x => x.name), ['Casa de la Sabiduría', 'Vrinda Parivar Internacional', 'World Vaisnava Association', 'OIDA Terapia', 'Unión de Sabiduría Ancestral — UDSA', 'Yoga Inbound Alliance']);
  for (const x of linked) assert.match(x.url, /^https:\/\/[a-z0-9.-]+\/$/, x.name);
  for (const file of [partners, read('src/pages/red-eco-aldeas.astro')]) {
    assert.match(file, /'url' in /);
    assert.match(file, /rel="noopener noreferrer"/);
  }
});
test('footer links existing destinations and explicitly published legal documents', () => {
  const footer = read('src/components/Footer.astro');
  for (const path of ['/alimentacion#huerta', '/nuestra-historia#origen', '/nuestra-historia', '/practica-espiritual', '/hospedaje#faq', '/contacto']) {
    assert.ok(footer.includes(`l('${path}')`), path);
  }
  assert.match(footer, /href="mailto:contacto@varsana.com"/);
  assert.match(footer, /href="https:\/\/wa.me\/573214538242"/);
  // Jaime autorizó publicar los documentos iniciales para revisión jurídica.
  // El contrato sigue siendo no inventar destinos: todos se resuelven a rutas reales.
  assert.match(footer, /legalDocuments\[locale\]\.map/);
  assert.match(footer, /href=\{l\(`\/\$\{doc.slug\}`\)\}/);
  assert.match(footer, /<li>\{t\('footer.gallery'\)\}<\/li>/);
  assert.doesNotMatch(footer, /<li class="[^"]*cursor-pointer|href="#"|l\('\/(privacidad|condiciones|galeria)'\)/);
  assert.match(read('src/pages/nuestra-historia.astro'), /id="origen"/);
});

test('provenance accounts for every provided logo and verifies exact optimized bytes', () => {
  assert.equal(manifest.source_files_count, 11);
  assert.equal(homePartners.length + manifest.skipped_alternates.length, 11);
  assert.equal(manifest.assets.length, 10);
  for (const a of manifest.assets) {
    const bytes = readFileSync(new URL(`../${a.path}`, import.meta.url));
    assert.equal(bytes.length, a.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), a.sha256);
    // La foto de grupo usa variantes responsive; no aplicar el presupuesto de un logo a una foto grande.
    const budget = a.source_drive_id === '1ZGkED1HOvb2CEWHazgo2ZWs47YChqBuQ' ? 250000 : 150000;
    assert.ok(a.bytes < budget);
    assert.ok(a.width <= 1200 && a.height <= 1200);
    assert.match(a.source_sha256, /^[a-f0-9]{64}$/);
  }
});
