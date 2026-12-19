/** POST /api/contact con el handler real: origen, límite, validación con códigos, Opsroom y fallo de D1. */
import assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as textos from '../src/emails/textos-para-opsroom';

function load(path: string, deps: Record<string, unknown>) {
  const exports: Record<string, unknown> = {};
  runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (n: string) => deps[n], Response, Request, URL, TextEncoder, FormData, crypto: crypto.webcrypto, console: { error() {} } });
  return exports;
}

function harness({ d1Fails = false, limited = false, opsroomOk = true, ackFails = false } = {}) {
  const inserts: unknown[][] = [];
  const acks: { to: string; props: Record<string, unknown>; id: number | null }[] = [];
  const telegram: string[] = [];
  const opsroom: Record<string, unknown>[] = [];
  const env = {
    DB: { prepare: () => ({ bind: (...v: unknown[]) => ({ run: async () => { if (d1Fails) throw new Error('D1 down'); inserts.push(v); return { meta: { last_row_id: 3 } }; } }) }) },
    CONTACT_LIMITER: { limit: async () => ({ success: !limited }) },
  };
  const guard = load('../src/lib/form-guard.ts', { 'cloudflare:workers': { env } });
  const opsroomLib = load('../src/lib/opsroom.ts', { 'cloudflare:workers': { env }, '@/src/lib/volunteer': {} });
  const api = load('../src/pages/api/contact.ts', {
    'cloudflare:workers': { env },
    '@/src/lib/form-guard': guard,
    '@/src/lib/telegram': { escapeHTML: (s: string) => s.replace(/</g, '&lt;'), sendTelegramMessage: async (t: string) => { telegram.push(t); } },
    '@/src/lib/opsroom': {
      acuseDe: opsroomLib.acuseDe,
      origenSano: opsroomLib.origenSano,
      buildContactTask: (c: Record<string, unknown>) => ({ tipo: 'contacto', ...c }),
      postToOpsroomFlow: async (_f: string, p: Record<string, unknown>) => { opsroom.push({ ...p, acusesAntes: acks.length }); return opsroomOk; },
    },
    '@/src/emails/textos-para-opsroom': textos,
    '@/src/lib/email': {
      sendAcknowledgementEmail: async (to: string, props: Record<string, unknown>, id: number | null) => {
        acks.push({ to, props, id }); if (ackFails) throw new Error('Acknowledgement email unavailable');
        return 'Recibimos tu mensaje — Varsana';
      },
    },
  }) as { POST: (c: { request: Request }) => Promise<Response> };
  const send = async (body: Record<string, string>, origin: string | null = 'https://varsana.com') => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(body)) fd.set(k, v);
    const res = await api.POST({ request: new Request('https://varsana.com/api/contact', { method: 'POST', body: fd, headers: origin ? { Origin: origin } : {} }) });
    return { status: res.status, body: await res.json() as Record<string, any> };
  };
  return { send, inserts, telegram, opsroom, acks };
}

const valid = { nombre: 'Ana', email: 'ana@example.com', mensaje: 'Hola, ¿hay cupo el sábado?', locale: 'en', pagina: '/en/contacto' };

test('a valid message goes to D1, Telegram and Opsroom (lead + task)', async () => {
  const h = harness();
  const r = await h.send(valid);
  assert.equal(r.status, 200); assert.equal(r.body.success, true);
  assert.equal(h.inserts.length, 1);
  assert.match(h.telegram[0], /Nuevo contacto/);
  assert.equal(h.opsroom[0].email, 'ana@example.com'); assert.equal(h.opsroom[0].locale, 'en');
});

test('only from the site, and rate limited', async () => {
  assert.equal((await harness().send(valid, 'https://evil.example')).body.code, 'forbidden_origin');
  assert.equal((await harness().send(valid, null)).body.code, 'forbidden_origin');
  const r = await harness({ limited: true }).send(valid);
  assert.equal(r.status, 429); assert.equal(r.body.code, 'rate_limited');
});

test('validation answers with codes the page translates; message is required', async () => {
  const h = harness();
  assert.equal((await h.send({ ...valid, mensaje: '  ' })).body.code, 'missing_fields');
  assert.equal((await h.send({ ...valid, email: 'no-es-correo' })).body.code, 'invalid_email');
  assert.equal((await h.send({ ...valid, mensaje: 'x'.repeat(2001) })).body.code, 'too_long');
  assert.equal(h.inserts.length + h.telegram.length + h.opsroom.length + h.acks.length, 0);
});

test('honeypot: fake success and nothing is stored or sent', async () => {
  const h = harness();
  const r = await h.send({ ...valid, website: 'http://spam' });
  assert.equal(r.body.success, true);
  assert.equal(h.inserts.length + h.telegram.length + h.opsroom.length + h.acks.length, 0);
});

test('the site no longer sends the acknowledgement: Opsroom gets the reply subject and the backup acknowledgement', async () => {
  const h = harness();
  await h.send(valid);
  assert.equal(h.acks.length, 0, 'Ananda answers from Opsroom; the acknowledgement is only a backup');
  const c = h.opsroom[0].correos as { asuntoRespuesta: string; acuse: { asunto: string; texto: string } };
  assert.equal(c.asuntoRespuesta, 'Re: your message to Varsana');
  assert.equal(c.acuse.asunto, 'We received your message — Varsana');
  assert.match(c.acuse.texto, /^Hello Ana,\n\nThank you for writing to us/);
  assert.doesNotMatch(c.acuse.texto, /cupo el sábado/, 'the acknowledgement never repeats their message');
  const es = harness();
  await es.send({ ...valid, locale: 'es' });
  assert.equal((es.opsroom[0].correos as any).asuntoRespuesta, 'Re: tu mensaje a Varsana');
  assert.match((es.opsroom[0].correos as any).acuse.texto, /^Hola Ana,\n\nGracias por escribirnos/);
});

test('if Opsroom does not get the message, the site sends the acknowledgement itself', async () => {
  const h = harness({ opsroomOk: false });
  const r = await h.send(valid);
  assert.equal(r.status, 200, 'D1 has it');
  assert.deepEqual(JSON.parse(JSON.stringify(h.acks)), [{ to: 'ana@example.com', props: { kind: 'contacto', locale: 'en', nombre: 'Ana' }, id: 3 }]);
  const falla = await harness({ opsroomOk: false, ackFails: true }).send(valid);
  assert.equal(falla.status, 200, 'a failed acknowledgement does not fail the message');
});

test('if D1 fails the message is not lost when Opsroom received it; error only if nobody did', async () => {
  const saved = harness({ d1Fails: true });
  const r = await saved.send(valid);
  assert.equal(r.status, 200);
  assert.match(saved.telegram[0], /única copia/);
  const lost = await harness({ d1Fails: true, opsroomOk: false }).send(valid);
  assert.equal(lost.status, 500); assert.equal(lost.body.code, 'server_error');
});

test('the contact page sends the locale, requires the message and maps codes to its own language', () => {
  const page = readFileSync(new URL('../src/pages/contacto.astro', import.meta.url), 'utf8');
  assert.match(page, /name="locale"/);
  assert.match(page, /id="mensaje"[\s\S]{0,80}required/);
  assert.match(page, /autocomplete="email"/);
  assert.match(page, /errors\[data\.code/);
});
