import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, createHmac, webcrypto } from 'node:crypto';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import { esRefDePagoVoluntariado, esTokenDePago, estadoDePago, nuevoTokenDePago, urlDePago } from '../src/lib/voluntariado-pago';
import { APORTE_MAX } from '../src/lib/aportes';
import { APORTE_TIERS, NOCHES_MAX, estimateAporte } from '../src/lib/volunteer';
import { acknowledgementCopy } from '../src/emails/AcknowledgementEmail';
import { es as pagoEs, en as pagoEn } from '../src/i18n/dictionaries/voluntariadoPago';

// Pago del aporte de manutención del voluntariado: el enlace de la aceptación, la ruta
// /api/voluntariado-pago y el webhook de Bold contra el esquema real en SQLite. Solo se
// sustituyen la plataforma y los envíos (correo, Telegram, Opsroom, Umami).
const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const nativeRequire = createRequire(import.meta.url);
const pythonSQL = `
import json, sqlite3, sys
p=json.load(sys.stdin)
c=sqlite3.connect(p['path']); c.row_factory=sqlite3.Row
try:
 if 'schema' in p: c.executescript(p['schema'])
 out=[]
 for s in p.get('statements',[]):
  cur=c.execute(s['sql'],s.get('params',[]))
  rows=[dict(r) for r in cur.fetchall()] if cur.description else []
  out.append({'results':rows,'meta':{'changes':c.execute('SELECT changes()').fetchone()[0]},'success':True})
 c.commit(); print(json.dumps(out))
except Exception:
 c.rollback(); raise
finally: c.close()
`;
class LocalDB {
  path = join(mkdtempSync(join(tmpdir(), 'voluntariado-pago-db-')), 'db.sqlite');
  constructor() { this.execute([], read('db/schema.sql')); }
  execute(statements: {sql: string; params: unknown[]}[], schema?: string) {
    const p = spawnSync('/usr/bin/python3', ['-c', pythonSQL], {
      input: JSON.stringify({path: this.path, statements, schema}), encoding: 'utf8',
      env: {PATH: '/usr/bin:/bin', HOME: process.env.HOME!, TMPDIR: tmpdir()},
    });
    if (p.status !== 0) throw new Error(p.stderr);
    return JSON.parse(p.stdout);
  }
  prepare(sql: string) {
    const db = this;
    return new class Statement {
      params: unknown[] = [];
      sql = sql;
      bind(...params: unknown[]) { this.params = params; return this; }
      async first() { return db.execute([this])[0].results[0] ?? null; }
      async run() { return db.execute([this])[0]; }
    }();
  }
  rows(table = 'volunteer_payments') { return this.execute([{sql: `SELECT * FROM ${table}`, params: []}])[0].results as Record<string, any>[]; }
}


const TOKEN = '0123456789abcdef0123456789abcdef';
const SECRET = 'dummy-production-secret';
const HOY = '2026-12-31';
const APORTE = 15 * 38000;

function harness(config: Record<string, unknown> = {}) {
  const db = new LocalDB();
  const env = {DB: db, BOLD_SECRET_KEY: SECRET, BOLD_API_KEY: 'dummy-identity-key', ...config};
  const sent: any[] = [];
  let emailFails = false;
  const cache = new Map<string, any>();
  const load = (file: string): any => {
    file = resolve(file);
    if (cache.has(file)) return cache.get(file);
    const output = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
    }).outputText;
    const exports = {};
    cache.set(file, exports);
    const mockedRequire = (id: string): any => {
      if (id === 'cloudflare:workers') return {env};
      if (id === 'astro:content') return {getEntry: async () => null};
      if (id === '@/src/lib/email') return {
        sendOrderConfirmationEmail: async () => { throw new Error('a volunteer payment must never send a booking confirmation'); },
        sendAcknowledgementEmail: async (to: string, props: any, id: number) => {
          sent.push({canal: 'correo', to, props, id});
          if (emailFails) throw new Error('dummy failure');
          return acknowledgementCopy(props).subject;
        },
      };
      if (id === '@/src/lib/telegram') return {
        ...load(join(root, 'src/lib/telegram.ts')),
        sendTelegramMessage: async (text: string) => { sent.push({canal: 'telegram', text}); },
      };
      if (id === '@/src/lib/medicion') return {
        ...load(join(root, 'src/lib/medicion.ts')),
        enviarEventoServidor: async (e: any) => { sent.push({canal: 'umami', ...e}); },
      };
      if (id === '@/src/lib/opsroom') return {
        ...load(join(root, 'src/lib/opsroom.ts')),
        postToOpsroomFlow: async (flow: string, p: any) => { sent.push({canal: 'opsroom', flow, p}); return true; },
      };
      if (id === '@/src/lib/form-guard') return {...load(join(root, 'src/lib/form-guard.ts')), todayInBogota: () => HOY};
      if (id.startsWith('@/')) return load(join(root, id.slice(2)) + '.ts');
      if (id.startsWith('.')) return load(resolve(dirname(file), id) + (id.endsWith('.ts') ? '' : '.ts'));
      if (id.startsWith('node:')) return nativeRequire(id);
      throw new Error(`Unexpected import ${id}`);
    };
    vm.runInNewContext(`(function(require,module,exports){${output}\n})`, {
      Buffer, URL, Request, Response, Headers, TextEncoder, TextDecoder, crypto: webcrypto, setTimeout, clearTimeout, AbortController, Intl,
      console: {log() {}, warn() {}, error() {}},
    }, {filename: file})(mockedRequire, {exports}, exports);
    return exports;
  };
  const webhook = load(join(root, 'src/pages/api/webhook/bold.ts')).POST;
  const api = load(join(root, 'src/pages/api/voluntariado-pago.ts'));
  const firmar = (raw: string) => createHmac('sha256', SECRET).update(Buffer.from(raw, 'utf8').toString('base64')).digest('hex');
  return {
    db, sent,
    setEmailFailure() { emailFails = true; },
    canales() { return sent.map((s) => s.canal === 'opsroom' ? `opsroom:${s.flow}:${s.p.tipo}` : s.canal); },
    /** Una postulación ya guardada, como la deja POST /api/volunteer. */
    postular({token = TOKEN, llegada = '2027-01-10', salida = '2027-01-25', noches = 15, aporte = APORTE as number | null, locale = 'es', pago_estado = null as string | null} = {}) {
      db.execute([{sql: `INSERT INTO volunteer_applications(nombre,email,telefono,pais,edad,llegada,salida,noches,datos,locale,pago_token,aporte,pago_estado)
        VALUES ('Valeria Prueba','valeria@example.invalid','+57 300 000 0000','Colombia',20,?,?,?,'{}',?,?,?,?)`, params: [llegada, salida, noches, locale, token, aporte, pago_estado]}]);
    },
    async abrir(body: unknown, headers: Record<string, string> = {origin: 'https://varsana.com', 'content-type': 'application/json'}) {
      return await api.POST({request: new Request('https://varsana.com/api/voluntariado-pago', {method: 'POST', body: JSON.stringify(body), headers})}) as Response;
    },
    async estado(q: string) {
      return await api.GET({request: new Request(`https://varsana.com/api/voluntariado-pago?${q}`)}) as Response;
    },
    async bold(ref: string, type = 'SALE_APPROVED', total = APORTE, currency = 'COP', signature?: string) {
      const raw = JSON.stringify({id: 'event-1', type, subject: 'payment-1', data: {payment_id: 'payment-1', metadata: {reference: ref}, amount: {total, currency}}});
      return await webhook({request: new Request('https://dummy.invalid/api/webhook/bold', {method: 'POST', body: raw, headers: {'x-bold-signature': signature ?? firmar(raw)}})}) as Response;
    },
    postulacion() { return db.rows('volunteer_applications')[0]; },
  };
}
const json = async (r: Response) => await r.json() as Record<string, any>;

// --- El enlace ---

test('el enlace de pago es opaco, uno por postulación, y abre la página en el idioma de la persona', () => {
  const a = nuevoTokenDePago(), b = nuevoTokenDePago();
  assert.ok(esTokenDePago(a) && esTokenDePago(b) && a !== b);
  for (const malo of ['', 'abc', a.toUpperCase(), a + '0', `${a}'--`, null, 7]) assert.equal(esTokenDePago(malo), false, String(malo));
  assert.equal(urlDePago(TOKEN, 'es'), `https://varsana.com/pago/voluntariado?t=${TOKEN}`);
  assert.equal(urlDePago(TOKEN, 'en'), `https://varsana.com/en/pago/voluntariado?t=${TOKEN}`);
  assert.ok(esRefDePagoVoluntariado('voluntariado-11111111-2222-4333-8444-555555555555'));
  assert.equal(esRefDePagoVoluntariado('aporte-11111111-2222-4333-8444-555555555555'), false);
  // /pago/… ya queda fuera de los buscadores y sin caché: la página muestra el nombre de la persona.
  const middleware = read('src/middleware.ts');
  assert.match(middleware, /NOINDEX = \/\^\(\?:\\\/en\)\?\\\/\(\?:pago\|/);
  assert.match(middleware, /pago\(\?:\\\/\|\$\)\/\.test\(pathname\)\) set\('Cache-Control', 'no-store'\)/);
});

test('se puede pagar hasta que termina la estancia; pagada, ya no', () => {
  assert.equal(estadoDePago({pago_estado: null, salida: '2027-01-25'}, HOY), 'pending');
  assert.equal(estadoDePago({pago_estado: null, salida: HOY}, HOY), 'pending');
  assert.equal(estadoDePago({pago_estado: null, salida: '2026-12-30'}, HOY), 'closed');
  assert.equal(estadoDePago({pago_estado: 'paid', salida: '2026-12-30'}, HOY), 'paid');
  assert.ok(estimateAporte(NOCHES_MAX) <= APORTE_MAX, 'la estancia más larga cabe en el tope de Bold');
  assert.ok(Math.min(...APORTE_TIERS.map((t) => t.porNoche)) >= 1000, 'una noche supera el mínimo de Bold');
});

// --- Abrir el pago ---

test('abrir el pago cobra el aporte guardado en la postulación, nunca un monto del navegador', async () => {
  const h = harness();
  h.postular();
  const r = await h.abrir({token: TOKEN, amount: 1000, locale: 'es'});
  assert.equal(r.status, 200);
  const p = await json(r);
  assert.match(p.orderId, /^voluntariado-[0-9a-f-]{36}$/);
  assert.equal(p.amount, APORTE); assert.equal(p.currency, 'COP');
  assert.equal(p.integritySignature, createHash('sha256').update(`${p.orderId}${APORTE}COP${SECRET}`).digest('hex'));
  assert.equal(p.redirectionUrl, 'https://varsana.com/pago/voluntariado/resultado');
  assert.equal(JSON.stringify(p).includes('valeria@example.invalid'), false, 'el enlace no entrega el correo de la persona');
  const [intento] = h.db.rows();
  assert.equal(intento.bold_order_id, p.orderId); assert.equal(intento.amount, APORTE); assert.equal(intento.status, 'pending');
  assert.equal(h.postulacion().pago_estado, null, 'abrir el pago no lo da por hecho');
  assert.equal(h.sent.length, 0);
  const en = await json(await h.abrir({token: TOKEN, locale: 'en'}));
  assert.equal(en.redirectionUrl, 'https://varsana.com/en/pago/voluntariado/resultado');
  assert.notEqual(en.orderId, p.orderId, 'cada intento tiene su referencia');
});

test('solo desde el sitio, en JSON, con un enlace que exista y una estancia que no haya terminado', async () => {
  const h = harness();
  h.postular();
  h.postular({token: 'f'.repeat(32), llegada: '2026-12-20', salida: '2026-12-30', noches: 10, aporte: 450000});
  h.postular({token: 'e'.repeat(32), aporte: null});
  const codigo = async (r: Response) => [r.status, (await json(r)).code];
  assert.deepEqual(await codigo(await h.abrir({token: TOKEN}, {origin: 'https://otro.invalid', 'content-type': 'application/json'})), [403, 'forbidden_origin']);
  assert.deepEqual(await codigo(await h.abrir({token: TOKEN}, {origin: 'https://varsana.com', 'content-type': 'text/plain'})), [415, 'invalid_request']);
  assert.deepEqual(await codigo(await h.abrir({token: 'no-es-un-enlace'})), [404, 'not_found']);
  assert.deepEqual(await codigo(await h.abrir({token: 'a'.repeat(32)})), [404, 'not_found']);
  assert.deepEqual(await codigo(await h.abrir({token: 'e'.repeat(32)})), [404, 'not_found'], 'una postulación anterior al enlace no tiene monto');
  assert.deepEqual(await codigo(await h.abrir({token: 'f'.repeat(32)})), [409, 'closed']);
  assert.equal(h.db.rows().length, 0);
  const sinBold = harness({BOLD_API_KEY: ''});
  sinBold.postular();
  assert.deepEqual(await codigo(await sinBold.abrir({token: TOKEN})), [503, 'payment_unavailable']);
});

// --- El aviso de Bold ---

test('pago aprobado: cupo asegurado, constancia, Telegram, y en Opsroom nota y paso a Cliente, sin ninguna tarea', async () => {
  const h = harness();
  h.postular();
  const {orderId} = await json(await h.abrir({token: TOKEN, sesion: 'aaa.bbb.ccc'}));
  assert.equal((await json(await h.estado(`t=${TOKEN}`))).status, 'pending');
  const r = await h.bold(orderId);
  assert.equal(r.status, 200);
  assert.equal(h.db.rows()[0].status, 'paid');
  const a = h.postulacion();
  assert.equal(a.pago_estado, 'paid'); assert.ok(!Number.isNaN(Date.parse(a.pagado_en)));
  assert.deepEqual(h.canales(), ['correo', 'telegram', 'opsroom:VOLUNTARIADO:voluntariado-pago', 'umami']);
  const [correo, telegram, opsroom, umami] = h.sent;
  assert.match(telegram.text, /Voluntariado pagado: cupo asegurado/); assert.match(telegram.text, /\$570\.000 COP/);
  assert.equal(correo.to, 'valeria@example.invalid');
  assert.deepEqual(JSON.parse(JSON.stringify(correo.props)), {kind: 'voluntariadoPago', locale: 'es', nombre: 'Valeria Prueba', llegada: '2027-01-10', salida: '2027-01-25', noches: 15, monto: APORTE});
  assert.equal(opsroom.p.correo, 'valeria@example.invalid');
  assert.match(opsroom.p.titulo, /^Voluntariado pagado · /);
  assert.equal('tarea' in opsroom.p, false, 'el sitio no pide ninguna tarea'); assert.equal('cuerpo' in opsroom.p, false);
  assert.match(opsroom.p.nota, /Su cupo quedó asegurado\./); assert.match(opsroom.p.nota, /Aporte pagado: \$570\.000 COP \(100 %\)/);
  assert.match(opsroom.p.nota, /Constancia enviada desde el sitio: «Recibimos tu aporte: tu cupo en el voluntariado está asegurado — Varsana»\./);
  assert.equal(umami.nombre, 'voluntariado-pagado'); assert.equal(umami.sesion, 'aaa.bbb.ccc');
  // lo que consulta el flujo antes del recordatorio y lo que ve la persona
  assert.equal((await json(await h.estado(`t=${TOKEN}`))).status, 'paid');
  assert.equal((await json(await h.estado(`ref=${orderId}`))).status, 'paid');
  assert.deepEqual([(await h.abrir({token: TOKEN})).status], [409], 'pagado no se vuelve a cobrar');
  // Bold repite el aviso: nada se manda dos veces
  assert.equal((await json(await h.bold(orderId))).reason, 'already_paid');
  assert.equal(h.sent.length, 4);
});

test('la constancia dice que el cupo quedó asegurado, en el idioma de la postulación', () => {
  const es = acknowledgementCopy({kind: 'voluntariadoPago', locale: 'es', nombre: 'Valeria', llegada: '2027-01-10', salida: '2027-01-25', noches: 15, monto: APORTE});
  assert.match(es.parrafos[0], /Recibimos tu aporte de manutención de \$570\.000 COP\. Tu cupo en el voluntariado quedó asegurado del 10 de enero de 2027 al 25 de enero de 2027 \(15 noches\)\./);
  const en = acknowledgementCopy({kind: 'voluntariadoPago', locale: 'en', nombre: 'Ann', llegada: '2027-01-10', salida: '2027-01-11', noches: 1, monto: 50000});
  assert.match(en.parrafos[0], /Your place in the volunteer program is secured from January 10, 2027 to January 11, 2027 \(1 night\)\./);
  // el acuse de la postulación ya no promete «confirmar»: explica cómo se asegura el cupo
  const acuse = acknowledgementCopy({kind: 'voluntariado', locale: 'es', nombre: 'Valeria', llegada: '2027-01-10', salida: '2027-01-25', noches: 15});
  assert.match(acuse.parrafos.join(' '), /recibirás un enlace de pago, y el cupo se asegura con el pago completo del aporte de manutención antes de llegar/);
});

test('rechazado: no asegura nada y la persona puede volver a intentarlo; un aprobado posterior del mismo intento vale', async () => {
  const h = harness();
  h.postular();
  const {orderId} = await json(await h.abrir({token: TOKEN}));
  assert.equal((await h.bold(orderId, 'SALE_REJECTED')).status, 200);
  assert.equal(h.db.rows()[0].status, 'failed'); assert.equal(h.postulacion().pago_estado, null); assert.equal(h.sent.length, 0);
  assert.equal((await json(await h.estado(`t=${TOKEN}`))).status, 'pending', 'el flujo todavía le recordaría el pago');
  assert.equal((await h.abrir({token: TOKEN})).status, 200, 'otro intento con el mismo enlace');
  assert.equal((await h.bold(orderId)).status, 200);
  assert.equal(h.postulacion().pago_estado, 'paid'); assert.equal(h.sent.length, 4);
});

test('monto distinto, firma inválida o referencia desconocida: no se asegura ningún cupo', async () => {
  const h = harness();
  h.postular();
  const {orderId} = await json(await h.abrir({token: TOKEN}));
  assert.equal((await h.bold(orderId, 'SALE_APPROVED', APORTE, 'COP', 'f'.repeat(64))).status, 401);
  assert.equal((await h.bold(orderId, 'SALE_APPROVED', APORTE - 1)).status, 409);
  assert.equal((await h.bold(orderId, 'SALE_APPROVED', APORTE - 1)).status, 409);
  assert.deepEqual(h.canales(), ['telegram'], 'la revisión se avisa una sola vez, por Telegram y sin tarea');
  assert.match(h.sent[0].text, /En el sitio:<\/b> 570000 COP/);
  assert.equal((await json(await h.bold('voluntariado-99999999-2222-4333-8444-555555555555'))).reason, 'order_not_found');
  assert.equal(h.postulacion().pago_estado, null); assert.equal(h.db.rows()[0].status, 'pending');
});

test('dos intentos aprobados de la misma postulación: el primero asegura el cupo y el segundo va a revisión', async () => {
  const h = harness();
  h.postular();
  const a = await json(await h.abrir({token: TOKEN}));
  const b = await json(await h.abrir({token: TOKEN}));
  await h.bold(a.orderId);
  const r = await json(await h.bold(b.orderId));
  assert.equal(r.review, true);
  assert.deepEqual(h.canales(), ['correo', 'telegram', 'opsroom:VOLUNTARIADO:voluntariado-pago', 'umami', 'telegram']);
  assert.match(h.sent[4].text, /ya estaba pagada o que la persona reemplazó/);
  assert.equal(h.sent.filter((s) => s.canal === 'correo').length, 1, 'una sola constancia');
});

test('si la constancia no sale, el pago vale igual y Telegram le pide al equipo escribirle', async () => {
  const h = harness();
  h.postular({locale: 'en'});
  h.setEmailFailure();
  const {orderId} = await json(await h.abrir({token: TOKEN}));
  assert.equal((await h.bold(orderId)).status, 200);
  assert.equal(h.postulacion().pago_estado, 'paid');
  const opsroom = h.sent.find((s) => s.canal === 'opsroom');
  assert.match(opsroom.p.nota, /No se pudo enviar la constancia del pago/);
  const telegram = h.sent.find((s) => s.canal === 'telegram');
  assert.match(telegram.text, /· EN/); assert.match(telegram.text, /No le llegó la constancia del pago: hay que escribirle\.$/);
});

// --- Las páginas ---

test('la página de pago muestra el monto de D1 y la regla; el resultado solo cree a D1', () => {
  const page = read('src/pages/pago/voluntariado.astro');
  assert.match(page, /FROM volunteer_applications WHERE pago_token = \?/);
  assert.match(page, /noindex/); assert.match(page, /estadoDePago\(p, todayInBogota\(\)\)/);
  assert.match(page, /<VoluntariadoPagoButton client:load token=\{token\}/);
  const boton = read('src/components/VoluntariadoPagoButton.tsx');
  assert.match(boton, /fetch\("\/api\/voluntariado-pago"/);
  assert.doesNotMatch(boton, /amount:\s*(monto|props)/, 'el navegador no manda el monto');
  const resultado = read('src/pages/pago/voluntariado/resultado.astro');
  assert.match(resultado, /FROM volunteer_payments WHERE bold_order_id = \?/);
  assert.doesNotMatch(resultado, /searchParams\.get\('bold-tx-status'\)/, 'el estado de la URL no es evidencia de pago');
  for (const d of [pagoEs, pagoEn]) {
    assert.match(d.intro, /100 ?%/);
    for (const k of ['rate_limited', 'payment_unavailable', 'already_paid', 'closed', 'not_found', 'generic'] as const) assert.ok(d.errors[k], k);
  }
  const migracion = read('db/migrations/0009_volunteer_payments.sql');
  for (const col of ['pago_token', 'aporte', 'pago_estado', 'pagado_en']) assert.match(migracion, new RegExp(`ADD COLUMN ${col} `));
  assert.match(migracion, /CREATE TABLE IF NOT EXISTS volunteer_payments/);
});
