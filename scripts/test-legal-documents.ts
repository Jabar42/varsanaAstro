import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { legalDocuments, LEGAL_VERSION, LEGAL_UPDATED } from '../src/lib/legal-documents';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const expected = ['politica-de-pagos-y-reservaciones', 'politica-de-privacidad', 'terminos-y-condiciones', 'normas-de-visita', 'autorizaciones'];
const textOf = (slug: string, locale: 'es' | 'en' = 'es') => {
  const doc = legalDocuments[locale].find((d) => d.slug === slug);
  assert.ok(doc, slug);
  return doc.sections.flatMap((s) => [s.title, ...s.paragraphs, ...(s.items ?? [])]).join('\n');
};

test('documentos legales: versión fechada y conjunto exacto ES/EN', () => {
  assert.match(LEGAL_VERSION, /^\d{4}-\d{2}-\d{2}\.\d+$/);
  assert.match(LEGAL_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  for (const lang of ['es', 'en'] as const) {
    assert.deepEqual(legalDocuments[lang].map((d) => d.slug), expected);
    assert.equal(new Set(legalDocuments[lang].map((d) => d.slug)).size, expected.length);
  }
});

for (const slug of expected) {
  test(`documento ${slug}: ruta explícita, traducción completa y secciones navegables`, () => {
    const route = `src/pages/${slug}.astro`;
    assert.ok(existsSync(new URL(route, root)));
    assert.match(read(route), new RegExp(`LegalDocument slug="${slug}"`));
    const es = legalDocuments.es.find((d) => d.slug === slug)!;
    const en = legalDocuments.en.find((d) => d.slug === slug)!;
    assert.deepEqual(en.sections.map((s) => s.id), es.sections.map((s) => s.id));
    assert.notEqual(en.title, es.title);
    for (const doc of [es, en]) {
      assert.ok(doc.summary.length >= 40);
      assert.ok(doc.sections.length >= 5);
      assert.ok(!Object.hasOwn(doc, 'reviewPoints'), 'el módulo público no contiene notas internas');
      assert.equal(new Set(doc.sections.map((s) => s.id)).size, doc.sections.length);
      for (const section of doc.sections) {
        assert.match(section.id, /^[a-z0-9-]+$/);
        assert.ok(section.title.length > 0);
        assert.ok(section.paragraphs.length > 0);
        assert.ok(section.paragraphs.every((p) => p.trim().length > 0));
      }
    }
    assert.ok(textOf(slug).length >= 1200, `${slug}: contenido no trivial`);
    assert.ok(textOf(slug, 'en').length >= 1200, `${slug}: traducción no trivial`);
    assert.doesNotMatch(textOf(slug), /amigom775559201|21004239201|860047755|<script|\bTODO\b|\bTBD\b/);
  });
}

test('pagos: Bold y saldo de 90 días sin renuncia general a derechos legales', () => {
  const text = textOf('politica-de-pagos-y-reservaciones');
  assert.match(text, /Bold/);
  assert.match(text, /100\s*%|100 por ciento/);
  assert.match(text, /90/);
  assert.match(text, /15/);
  assert.match(text, /3 días|tres días|72 horas/);
  assert.match(text, /retracto/i);
  assert.match(text, /reversión/i);
  assert.match(text, /anteriores|preexistentes|ya contratadas/i);
  assert.match(text, /no.*(?:repitas|repetir|vuelvas a pagar)|antes de.*(?:pagar|repetir)/i);
});

test('privacidad: hechos técnicos y datos sensibles reconocidos, sin NIT inventado', () => {
  const text = textOf('politica-de-privacidad');
  for (const name of ['Cloudflare', 'Bold', 'Resend', 'Opsroom', 'Umami', 'varsana_locale']) assert.ok(text.includes(name), name);
  assert.match(text, /salud/i);
  assert.match(text, /sensible/i);
  assert.match(text, /contacto@varsana.com/);
  assert.doesNotMatch(text, /860047755|IGLESIA VAISNAVA|SPICK/, 'no inventar identidad jurídica a partir del histórico');
  assert.match(text, /suprimir|supresión/i);
});

test('autorizaciones: información al visitante, sin fingir consentimiento por navegar o pagar', () => {
  const text = textOf('autorizaciones');
  assert.match(text, /informativa|aquí se explican/i);
  assert.match(text, /publicidad|comunicaciones comerciales/i);
  assert.match(text, /imagen/i);
  assert.match(text, /salud/i);
  assert.match(text, /menores/i);
  assert.match(text, /no.*(?:registra|recoge|captura)|no.*(?:otorga|concede).*consentimiento/i);
  assert.match(text, /opcional|voluntari/i);
});

test('renderer seguro: sin HTML crudo ni notas internas, noindex y enlaces localizados', () => {
  const template = read('src/components/LegalDocument.astro');
  assert.doesNotMatch(template, /revisión jurídica|legal review|reviewPoints|pendientes-revision|data-legal-review/);
  assert.match(template, /noindex/);
  assert.doesNotMatch(template, /set:html/);
  assert.match(template, /localizePath/);
  assert.match(template, /LEGAL_VERSION/);
  assert.doesNotMatch(read('src/components/LegalNotice.astro'), /revisión jurídica|legal review|consent models|Modelos de autorizaciones/);
  // Son documentos provisionales: no ofrecerlos a buscadores mientras se revisan.
  for (const slug of expected) assert.ok(!read('src/pages/sitemap.xml.ts').includes(`'/${slug}'`));
});

test('las diez páginas públicas no contienen instrucciones editoriales ni checklists del abogado', () => {
  for (const locale of ['es', 'en'] as const) {
    for (const doc of legalDocuments[locale]) {
      const publicText = [doc.title, doc.summary, textOf(doc.slug, locale)].join('\n');
      assert.doesNotMatch(publicText, /revisión jurídica|legal review|puntos para revisión|points for legal|Texto propuesto|Proposed text|verificación documental|documentary verification|requieren validación|requires validation|propuestas para revisión|proposals for review/i, `${locale}/${doc.slug}`);
    }
  }
});

test('navegación: footer e índice HTML enlazan todos los documentos; avisos antes de formularios', () => {
  assert.match(read('src/components/Footer.astro'), /legalDocuments\[locale\]\.map/);
  assert.match(read('src/pages/mapa-del-sitio.astro'), /legalDocuments\[locale\]\.map/);
  for (const path of ['src/pages/hospedaje.astro', 'src/pages/hospedaje/[slug].astro']) assert.match(read(path), /<LegalNotice booking/);
  // En eventos y pasadías el aviso va dentro del formulario de reserva, al final: una casilla que hay que marcar, con los cuatro enlaces.
  const reserva = read('src/components/BoldPaymentButton.tsx');
  for (const ruta of ['/politica-de-pagos-y-reservaciones', '/terminos-y-condiciones', '/politica-de-privacidad', '/autorizaciones']) assert.ok(reserva.includes(`legal("${ruta}")`), ruta);
  assert.match(reserva, /type="checkbox"\s+required/);
  assert.match(reserva, /!accepted \? tx\.missingAccept/);
  for (const path of ['src/pages/contacto.astro', 'src/pages/voluntariado/postular.astro']) assert.match(read(path), /<LegalNotice/);
  for (const slug of expected.slice(0, 3)) assert.ok(read('src/emails/OrderConfirmationEmail.tsx').includes(`https://varsana.com/${slug}`));
});

test('FAQ: sin política de reembolso inventada ni condición absoluta heredada', () => {
  const sources = [read('src/i18n/translations.ts'), read('src/i18n/dictionaries/hospedajePage.ts'), read('src/i18n/dictionaries/voluntariadoPage.ts')].join('\n');
  assert.doesNotMatch(sources, /Reembolso completo si cancelas con más de 7 días|With 3 to 6 days, we refund 50%|No hacemos devoluciones de dinero|We do not issue refunds for lodging reservations|no tienen devolución de dinero|Bookings for our services are non-refundable/);
  assert.match(sources, /condiciones contratadas/);
});
