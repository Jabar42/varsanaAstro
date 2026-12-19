/** Postulación al voluntariado: validación compartida, POST /api/volunteer con el handler real, tarea de Opsroom y página. */
import assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as volunteer from '../src/lib/volunteer';
import * as textos from '../src/emails/textos-para-opsroom';
import { es as volEs, en as volEn } from '../src/i18n/dictionaries/voluntariadoPage';
import { es as formEs, en as formEn } from '../src/i18n/dictionaries/voluntariadoForm';

function load(path: string, deps: Record<string, unknown>) {
  const exports: Record<string, unknown> = {};
  runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (n: string) => deps[n], Response, Request, URL, TextEncoder, FormData, crypto: crypto.webcrypto, console: { error() {} } });
  return exports;
}

const HOY = '2026-12-10';
const valid = {
  llegada: '2027-01-10', salida: '2027-01-25', flexibilidad: 'semana', compania: 'solo',
  nombre: 'Valeria Prueba', email: 'valeria@example.com', telefono: '+57 305 712 9089', pais: 'Colombia', edad: '20',
  idiomas: ['es', 'en'], areas: [{ id: 'comunicacion', nivel: 'ensenar' }, { id: 'huerta', nivel: 'aprendiz' }],
  otrasHabilidades: 'Primeros auxilios, natación', experiencia: 'no',
  motivacion: 'Me encanta nadar, conocer lugares ocultos y ayudar a otros. Quiero aprender de la vida en comunidad y aportar con redes.',
  acuerdos: ['vegetariana', 'sinSustancias', 'servicio', 'convivencia'], salud: '',
  instagram: '@valeria', canal: 'instagram', consentimiento: true, locale: 'es',
};

test('a complete application is valid, normalized and priced by the page tiers', () => {
  const { data, errors } = volunteer.checkApplication(valid, HOY);
  assert.deepEqual(errors, {});
  assert.equal(data.noches, 15);
  assert.equal(data.edad, 20);
  assert.equal(data.aporteEstimado, 15 * 38000);
  assert.equal(volunteer.estimateAporte(3), 3 * 50000);
  assert.equal(volunteer.estimateAporte(4), 4 * 45000);
  assert.equal(volunteer.estimateAporte(14), 14 * 45000);
});

test('the price tiers match the amounts published on /voluntariado (ES and EN)', () => {
  const amounts = volunteer.APORTE_TIERS.map((t) => t.porNoche);
  assert.deepEqual(volEs.aporte.tiers.map((t) => t.amount), amounts);
  assert.deepEqual(volEn.aporte.tiers.map((t) => t.amount), amounts);
});

test('dates: from today (Colombia), up to a year, departure after arrival, at most 90 nights', () => {
  const err = (o: Record<string, unknown>) => volunteer.checkApplication({ ...valid, ...o }, HOY).errors;
  assert.equal(err({ llegada: '2026-12-09', salida: '2026-12-12' }).llegada, 'date_past');
  assert.equal(err({ llegada: HOY, salida: '2026-12-12' }).llegada, undefined);
  assert.equal(err({ llegada: '2027-12-11', salida: '2027-12-20' }).llegada, 'date_far');
  assert.equal(err({ salida: '2027-01-10' }).salida, 'stay_order');
  assert.equal(err({ salida: '2027-05-01' }).salida, 'stay_long');
  assert.equal(err({ llegada: '10/01/2027' }).llegada, 'invalid');
  assert.equal(err({ llegada: '' }).llegada, 'required');
});

test('person, skills, motivation, agreements and consent are checked with stable codes', () => {
  const err = (o: Record<string, unknown>) => volunteer.checkApplication({ ...valid, ...o }, HOY).errors;
  assert.equal(err({ email: 'no-es-correo' }).email, 'invalid_email');
  assert.equal(err({ telefono: '123' }).telefono, 'invalid_phone');
  assert.equal(err({ edad: '16' }).edad, 'underage');
  assert.equal(err({ idiomas: [] }).idiomas, 'required');
  assert.equal(err({ areas: [{ id: 'piloto', nivel: 'ensenar' }] }).areas, 'required');
  assert.equal(err({ motivacion: 'Quiero ir.' }).motivacion, 'too_short');
  assert.equal(err({ motivacion: 'x'.repeat(2001) }).motivacion, 'too_long');
  assert.equal(err({ acuerdos: ['vegetariana'] }).acuerdos, 'agreements');
  assert.equal(err({ consentimiento: false }).consentimiento, 'consent');
  assert.equal(err({ compania: 'pareja', acompanantes: '0' }).acompanantes, 'invalid');
  assert.equal(err({ canal: 'tiktok' }).canal, 'required');
});

test('every field of every step has a translated error and every option a label (ES and EN)', () => {
  const codes = ['required', 'invalid', 'invalid_email', 'invalid_phone', 'date_past', 'date_far', 'stay_order', 'stay_long', 'underage', 'too_long', 'too_short', 'agreements', 'consent'];
  for (const d of [formEs, formEn]) {
    for (const c of codes) assert.ok((d.errors as Record<string, string>)[c], c);
    for (const k of Object.keys(volunteer.AREAS)) assert.ok((d.options.areas as Record<string, string>)[k], k);
    for (const k of Object.keys(volunteer.ACUERDOS)) assert.ok((d.options.acuerdos as Record<string, string>)[k], k);
    assert.equal(d.steps.length, volunteer.PASOS.length);
  }
});

function harness({ d1Fails = false, limited = false, opsroomOk = true, ackFails = false } = {}) {
  const inserts: unknown[][] = [];
  const telegram: string[] = [];
  const acks: { to: string; props: Record<string, unknown>; id: number | null }[] = [];
  const opsroom: { flow: string; payload: Record<string, unknown>; acusesAntes: number }[] = [];
  const env = {
    DB: { prepare: () => ({ bind: (...v: unknown[]) => ({ run: async () => { if (d1Fails) throw new Error('D1 down'); inserts.push(v); return { meta: { last_row_id: 7 } }; } }) }) },
    VOLUNTEER_LIMITER: { limit: async () => ({ success: !limited }) },
  };
  const guard = load('../src/lib/form-guard.ts', { 'cloudflare:workers': { env } });
  const opsroomLib = load('../src/lib/opsroom.ts', { 'cloudflare:workers': { env }, '@/src/lib/volunteer': volunteer });
  const api = load('../src/pages/api/volunteer.ts', {
    'cloudflare:workers': { env },
    '@/src/lib/form-guard': { ...guard, todayInBogota: () => HOY },
    '@/src/lib/telegram': { escapeHTML: (s: string) => s.replace(/</g, '&lt;'), sendTelegramMessage: async (t: string) => { telegram.push(t); } },
    '@/src/lib/opsroom': {
      acuseDe: opsroomLib.acuseDe,
      origenSano: opsroomLib.origenSano,
      buildVolunteerTask: opsroomLib.buildVolunteerTask,
      postToOpsroomFlow: async (flow: string, payload: Record<string, unknown>) => { opsroom.push({ flow, payload, acusesAntes: acks.length }); return opsroomOk; },
    },
    '@/src/lib/volunteer': volunteer,
    '@/src/emails/textos-para-opsroom': textos,
    '@/src/lib/email': {
      sendAcknowledgementEmail: async (to: string, props: Record<string, unknown>, id: number | null) => {
        acks.push({ to, props, id }); if (ackFails) throw new Error('Acknowledgement email unavailable');
        return 'Recibimos tu postulación al voluntariado — Varsana';
      },
    },
  }) as { POST: (c: { request: Request }) => Promise<Response> };
  const send = async (body: unknown, { origin = 'https://varsana.com' as string | null, type = 'application/json' } = {}) => {
    const headers: Record<string, string> = { 'Content-Type': type };
    if (origin) headers.Origin = origin;
    const res = await api.POST({ request: new Request('https://varsana.com/api/volunteer', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers }) });
    return { status: res.status, body: await res.json() as Record<string, any> };
  };
  return { send, inserts, telegram, opsroom, acks };
}

test('a valid application goes to D1, Telegram and the Opsroom volunteer flow', async () => {
  const h = harness();
  const r = await h.send(valid);
  assert.equal(r.status, 200); assert.equal(r.body.success, true);
  assert.equal(h.inserts.length, 1);
  assert.equal(h.inserts[0][7], 15); // noches
  assert.equal(JSON.parse(String(h.inserts[0][10])).areas[0].id, 'comunicacion');
  assert.match(h.telegram[0], /Nueva postulación de voluntariado/);
  assert.match(h.telegram[0], /15 noches/);
  assert.match(h.telegram[0], /wa\.me\/573057129089/);
  assert.equal(h.opsroom[0].flow, 'VOLUNTARIADO');
  const task = h.opsroom[0].payload;
  assert.equal(task.tipo, 'voluntariado');
  assert.equal(task.correo, 'valeria@example.com');
  assert.equal(task.pais, 'Colombia');
  assert.match(String(task.titulo), /^Voluntariado · Valeria Prueba · 10 ene → 25 ene 2027 \(15 noches\)/);
  assert.match(String(task.cuerpo), /Fotografía, video y redes sociales \(puede enseñar\)/);
  assert.match(String(task.cuerpo), /Postulación #7 en D1/);
});

test('arriving today is accepted and flagged as urgent in Telegram and Opsroom', async () => {
  const h = harness();
  const r = await h.send({ ...valid, llegada: HOY, salida: '2026-12-13' });
  assert.equal(r.status, 200);
  assert.match(h.telegram[0], /^🚨 <b>URGENTE: llega HOY<\/b>/);
  assert.match(String(h.opsroom[0].payload.titulo), /^URGENTE · llega hoy · Voluntariado · /);
  assert.match(String(h.opsroom[0].payload.cuerpo), /^URGENTE: la persona quiere llegar HOY/);
});

test('a later arrival is not flagged as urgent', async () => {
  const h = harness();
  await h.send(valid);
  assert.doesNotMatch(h.telegram[0], /URGENTE/);
  assert.match(h.telegram[0], /^🌱/);
  assert.doesNotMatch(String(h.opsroom[0].payload.titulo), /URGENTE/);
});

test('health data never goes to Telegram, only to the Opsroom task', async () => {
  const h = harness();
  await h.send({ ...valid, salud: 'Alergia al maní' });
  assert.doesNotMatch(h.telegram[0], /maní/);
  assert.match(h.telegram[0], /información de salud/);
  assert.match(String(h.opsroom[0].payload.cuerpo), /Alergia al maní/);
});

test('the task is only the action: who to answer, urgency and health; the application lives in the lead', async () => {
  const h = harness();
  await h.send({ ...valid, salud: 'Alergia al maní', llegada: HOY, salida: '2026-12-13' });
  const tarea = String(h.opsroom[0].payload.tarea);
  assert.match(tarea, /^URGENTE: la persona quiere llegar HOY/);
  assert.match(tarea, /Revisar la postulación de Valeria Prueba/);
  assert.match(tarea, /está en su ficha del CRM/);
  assert.match(tarea, /Alergia al maní/);
  assert.doesNotMatch(tarea, /Fotografía, video y redes sociales/);
  const sinSalud = harness();
  await sinSalud.send(valid);
  assert.doesNotMatch(String(sinSalud.opsroom[0].payload.tarea), /salud|URGENTE/i);
});

test('the lead note carries the whole application except health, which stays in the task', async () => {
  const h = harness();
  await h.send({ ...valid, salud: 'Alergia al maní' });
  const nota = String(h.opsroom[0].payload.nota);
  assert.doesNotMatch(nota, /maní/);
  assert.match(nota, /está en la tarea de la postulación/);
  assert.match(nota, /Fotografía, video y redes sociales/);
  assert.match(nota, /Postulación #7 en D1/);
  const sinSalud = harness();
  await sinSalud.send(valid);
  assert.doesNotMatch(String(sinSalud.opsroom[0].payload.nota), /salud/i);
});

test('only from the site, rate limited, JSON only', async () => {
  assert.equal((await harness().send(valid, { origin: 'https://evil.example' })).body.code, 'forbidden_origin');
  assert.equal((await harness().send(valid, { origin: null })).body.code, 'forbidden_origin');
  const limited = await harness({ limited: true }).send(valid);
  assert.equal(limited.status, 429); assert.equal(limited.body.code, 'rate_limited');
  assert.equal((await harness().send('nombre=x', { type: 'application/x-www-form-urlencoded' })).body.code, 'invalid_request');
  assert.equal((await harness().send('{roto')).body.code, 'invalid_request');
});

test('invalid fields come back by name and nothing is stored or sent', async () => {
  const h = harness();
  const r = await h.send({ ...valid, email: 'x', acuerdos: [] });
  assert.equal(r.status, 400); assert.equal(r.body.code, 'invalid_fields');
  assert.equal(r.body.fields.email, 'invalid_email');
  assert.equal(r.body.fields.acuerdos, 'agreements');
  assert.equal(h.inserts.length + h.telegram.length + h.opsroom.length + h.acks.length, 0);
});

test('honeypot: fake success and nothing is stored or sent', async () => {
  const h = harness();
  const r = await h.send({ ...valid, website: 'http://spam' });
  assert.equal(r.body.success, true);
  assert.equal(h.inserts.length + h.telegram.length + h.opsroom.length + h.acks.length, 0);
});

test('the applicant gets an acknowledgement in their language with the dates, never health data', async () => {
  const h = harness();
  await h.send({ ...valid, locale: 'en' });
  assert.equal(h.acks.length, 1);
  assert.equal(h.acks[0].to, 'valeria@example.com'); assert.equal(h.acks[0].id, 7);
  assert.deepEqual(JSON.parse(JSON.stringify(h.acks[0].props)), {
    kind: 'voluntariado', locale: 'en', nombre: 'Valeria Prueba',
    llegada: valid.llegada, salida: valid.salida, noches: 15, llegaHoy: false,
  });
  const hoy = harness();
  await hoy.send({ ...valid, llegada: HOY, salida: '2026-12-13' });
  assert.equal(hoy.acks[0].props.llegaHoy, true); assert.equal(hoy.acks[0].props.locale, 'es');
  assert.equal(hoy.opsroom[0].payload.urgente, 'llega hoy', 'Opsroom crea la tarea aunque el acuse haya salido');
  assert.equal('urgente' in h.opsroom[0].payload, false);
});

test('a failed acknowledgement does not fail the application', async () => {
  const h = harness({ ackFails: true });
  const r = await h.send(valid);
  assert.equal(r.status, 200); assert.equal(h.inserts.length, 1); assert.equal(h.opsroom.length, 1);
  assert.match(String(h.opsroom[0].payload.nota), /No se pudo enviar el acuse automático: la persona no sabe que recibimos su postulación\.$/);
  assert.match(String(h.opsroom[0].payload.tarea), /No le llegó el acuse automático: escríbele tú\./);
  assert.equal(h.opsroom[0].payload.etapa, 'NUEVO');
});

test('the lead note says the acknowledgement went out, because it is sent before Opsroom hears', async () => {
  const h = harness();
  await h.send(valid);
  assert.equal(h.opsroom[0].acusesAntes, 1);
  assert.match(String(h.opsroom[0].payload.nota), /Acuse automático enviado desde el sitio: «Recibimos tu postulación al voluntariado — Varsana»\. Es automático, no una respuesta del equipo\.$/);
  assert.doesNotMatch(String(h.opsroom[0].payload.tarea), /acuse/);
  assert.equal(h.opsroom[0].payload.etapa, 'CONTACTADO', 'el acuse cuenta como primer contacto');
});

test('if D1 fails the application is not lost when Opsroom received it; error only if nobody did', async () => {
  const saved = harness({ d1Fails: true });
  assert.equal((await saved.send(valid)).status, 200);
  assert.match(saved.telegram[0], /No se guardó en la base de datos/);
  assert.match(String(saved.opsroom[0].payload.cuerpo), /No quedó en D1/);
  const lost = await harness({ d1Fails: true, opsroomOk: false }).send(valid);
  assert.equal(lost.status, 500); assert.equal(lost.body.code, 'server_error');
});

test('the volunteer page links to the form, and the form validates with the shared rules', () => {
  const info = readFileSync(new URL('../src/pages/voluntariado.astro', import.meta.url), 'utf8');
  assert.doesNotMatch(info, /l\('\/contacto'\)/);
  assert.match(info, /const applyUrl = l\('\/voluntariado\/postular'\)/);
  // Franja inicial, introducción, actividades, aporte, preguntas, cierre y barra fija.
  assert.ok((info.match(/href=\{applyUrl\}/g)?.length ?? 0) >= 7);
  assert.match(info, /data-apply-sticky/);
  const page = readFileSync(new URL('../src/pages/voluntariado/postular.astro', import.meta.url), 'utf8');
  assert.match(page, /from '@\/src\/lib\/volunteer'/);
  assert.match(page, /checkApplication\(collect\(\), hoy\)/);
  assert.match(page, /fetch\('\/api\/volunteer'/);
  assert.match(page, /name="website"/);
  assert.match(page, /autocomplete="email"/);
  for (const step of volunteer.PASOS) for (const f of step) assert.match(page, new RegExp(`data-field="${f}"`), f);
  const wrangler = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.match(wrangler, /"OPSROOM_VOLUNTARIADO_URL": "https:\/\/opsroom\.varsana\.com\/e\/varsana\/api\/flujos\/webhook\/flujo_/);
  assert.match(wrangler, /"VOLUNTEER_LIMITER"/);
});

test('Opsroom gets the acceptance email (sent by the flow 12 h later) and the health text it checks first', async () => {
  const h = harness();
  await h.send({ ...valid, locale: 'es' });
  const p = h.opsroom[0].payload as Record<string, string>;
  assert.equal(p.aceptacion_asunto, 'Tu voluntariado en Varsana está confirmado');
  assert.match(p.aceptacion_texto, /^Hola .+,\n\n¡Te damos la bienvenida al voluntariado de Varsana! Tu postulación quedó aceptada/);
  assert.match(p.aceptacion_texto, /El ingreso es de 8:00 a\. m\. a 5:00 p\. m\./);
  assert.match(p.aceptacion_texto, /aporte de manutención estimado es de \$[\d.]+ COP/);
  assert.equal(p.salud, (valid as any).salud ?? '', 'the flow reads health to decide; it never goes into the acceptance');
  if ((valid as any).salud) assert.ok(!p.aceptacion_texto.includes((valid as any).salud));
  assert.ok(!Number.isNaN(Date.parse(p.aceptacion_hasta)), 'the flow waits until this time')
  for (const r of volEs.recommendations.items) assert.ok(p.aceptacion_texto.includes(`- ${r}`), `recommendation: ${r}`);
  assert.match(p.aceptacion_texto, /puente peatonal de Granada/);
  assert.match(p.aceptacion_texto, /líder de voluntariado/);
  assert.ok(!/bold|pago|pagar/i.test(p.aceptacion_texto), 'no payment link for now');
  const en = harness();
  await en.send({ ...valid, locale: 'en' });
  assert.equal((en.opsroom[0].payload as any).aceptacion_asunto, 'Your volunteer stay at Varsana is confirmed');
  for (const r of volEn.recommendations.items) assert.ok((en.opsroom[0].payload as any).aceptacion_texto.includes(`- ${r}`), `recommendation: ${r}`);
});

test('the acceptance goes out 12 hours later, but in daytime in Colombia (8 a.m. to 7 p.m.)', () => {
  const { aceptacionHasta } = load('../src/lib/opsroom.ts', { 'cloudflare:workers': { env: {} }, '@/src/lib/volunteer': volunteer }) as { aceptacionHasta: (ahora: Date) => string };
  // 2:09 p. m. en Bogotá → a las 12 h son las 2:09 a. m.: sale a las 8:00 a. m. de ese día
  assert.equal(aceptacionHasta(new Date('2026-12-19T19:09:06Z')), '2026-12-20T13:00:00.000Z');
  // 3:00 a. m. → 3:00 p. m., de día: a las 12 h exactas
  assert.equal(aceptacionHasta(new Date('2026-12-19T08:00:00Z')), '2026-12-19T20:00:00.000Z');
  // 9:30 a. m. → 9:30 p. m., de noche: 8:00 a. m. del día siguiente
  assert.equal(aceptacionHasta(new Date('2026-12-19T14:30:00Z')), '2026-12-20T13:00:00.000Z');
  // 7:00 a. m. → 7:00 p. m. justo: ya es de noche
  assert.equal(aceptacionHasta(new Date('2026-12-19T12:00:00Z')), '2026-12-20T13:00:00.000Z');
  // 8:00 p. m. → 8:00 a. m. siguiente, justo cuando abre
  assert.equal(aceptacionHasta(new Date('2026-12-20T01:00:00Z')), '2026-12-20T13:00:00.000Z');
});
