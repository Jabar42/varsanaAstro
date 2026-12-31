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
import { APORTE_ALTO, APORTE_MAX, APORTE_MIN, TE, TES_INICIAL, TES_MAX, checkAporte, esRefDeAporte, resumenAporte, tesDe } from '../src/lib/aportes';
import { acknowledgementCopy } from '../src/emails/AcknowledgementEmail';
import { es as donarEs, en as donarEn } from '../src/i18n/dictionaries/donarPage';

// Aportes voluntarios («Invítanos un té»): reglas del monto, ruta /api/aportes y
// webhook de Bold contra el esquema real en SQLite. Solo se sustituyen la
// plataforma y los envíos (correo, Telegram, Opsroom, Umami).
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
  path = join(mkdtempSync(join(tmpdir(), 'aportes-db-')), 'db.sqlite');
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
  rows(table = 'donations') { return this.execute([{sql: `SELECT * FROM ${table}`, params: []}])[0].results as Record<string, any>[]; }
}

const REF = 'aporte-11111111-2222-4333-8444-555555555555';
const SECRET = 'dummy-production-secret';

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
        sendOrderConfirmationEmail: async () => { throw new Error('a contribution must never send a booking confirmation'); },
        sendAcknowledgementEmail: async (to: string, props: any, id: number) => {
          sent.push({canal: 'correo', to, props, id});
          if (emailFails) throw new Error('dummy failure');
          return 'Gracias por tu aporte — Varsana';
        },
      };
      if (id === '@/src/lib/telegram') return {
        sendTelegramMessage: async (text: string) => { sent.push({canal: 'telegram', text}); },
        buildAporteMessage: (a: any) => `aporte:${a.resumen}`,
        buildPaymentReviewMessage: (_: string, motivo: string) => `review:${motivo}`,
        buildSaleMessage: () => 'sale', buildEmailErrorMessage: () => 'email-error',
      };
      if (id === '@/src/lib/medicion') return {
        ...load(join(root, 'src/lib/medicion.ts')),
        enviarEventoServidor: async (e: any) => { sent.push({canal: 'umami', ...e}); },
      };
      if (id === '@/src/lib/opsroom') return {
        ...load(join(root, 'src/lib/opsroom.ts')),
        postToOpsroomFlow: async (flow: string, p: any) => { sent.push({canal: 'opsroom', flow, p}); return true; },
      };
      if (id.startsWith('@/')) return load(join(root, id.slice(2)) + '.ts');
      if (id.startsWith('.')) return load(resolve(dirname(file), id) + (id.endsWith('.ts') ? '' : '.ts'));
      if (id.startsWith('node:')) return nativeRequire(id);
      throw new Error(`Unexpected import ${id}`);
    };
    vm.runInNewContext(`(function(require,module,exports){${output}\n})`, {
      Buffer, URL, Request, Response, Headers, TextEncoder, TextDecoder, crypto: webcrypto, setTimeout, clearTimeout, AbortController,
      console: {log() {}, warn() {}, error() {}},
    }, {filename: file})(mockedRequire, {exports}, exports);
    return exports;
  };
  const webhook = load(join(root, 'src/pages/api/webhook/bold.ts')).POST;
  const aportes = load(join(root, 'src/pages/api/aportes.ts'));
  return {
    db, sent,
    setEmailFailure() { emailFails = true; },
    canales() { return sent.map((s) => s.canal === 'opsroom' ? `opsroom:${s.flow}:${s.p.tipo}` : s.canal); },
    seed(status = 'pending', amount = 3 * TE, locale = 'es') {
      db.execute([{sql: `INSERT INTO donations(bold_order_id,amount,status,donor_name,donor_email,locale,origen) VALUES (?,?,?,'Ana Pérez','ana@example.invalid',?,'Instagram')`, params: [REF, amount, status, locale]}]);
    },
    async bold(type = 'SALE_APPROVED', total = 3 * TE, currency = 'COP', signature?: string) {
      const raw = JSON.stringify({id: 'event-1', type, subject: 'payment-1', data: {payment_id: 'payment-1', metadata: {reference: REF}, amount: {total, currency}}});
      const firma = signature ?? createHmac('sha256', SECRET).update(Buffer.from(raw, 'utf8').toString('base64')).digest('hex');
      return await webhook({request: new Request('https://dummy.invalid/api/webhook/bold', {method: 'POST', body: raw, headers: {'x-bold-signature': firma}})}) as Response;
    },
    async crear(body: unknown, headers: Record<string, string> = {origin: 'https://varsana.com', 'content-type': 'application/json'}) {
      return await aportes.POST({request: new Request('https://varsana.com/api/aportes', {method: 'POST', body: JSON.stringify(body), headers})}) as Response;
    },
    async estado(ref: string) {
      return await aportes.GET({request: new Request(`https://varsana.com/api/aportes?ref=${encodeURIComponent(ref)}`)}) as Response;
    },
  };
}
const json = async (r: Response) => await r.json() as Record<string, any>;
const persona = {nombre: 'Ana Pérez', email: 'ana@example.invalid'};

// --- Reglas del monto ---

test('un té cuesta $6.000 y la página deja elegir cuántos con − y +', () => {
  assert.equal(TE, 6000);
  assert.equal(TES_INICIAL, 3);
  assert.ok(TES_MAX * TE <= APORTE_MAX, 'el tope del selector cabe en el monto máximo');
  const form = read('src/components/AporteForm.tsx');
  assert.match(form, /Math\.min\(TES_MAX, Math\.max\(1,/, 'el selector no baja de 1 ni pasa del tope');
  assert.match(form, /disabled=\{tes <= 1\}/); assert.match(form, /disabled=\{tes >= TES_MAX\}/);
  assert.equal(tesDe(18000), 3);
  assert.equal(tesDe(15000), null);
  assert.equal(resumenAporte(6000), '1 té ($6.000 COP)');
  assert.equal(resumenAporte(4000), '$4.000 COP', 'un aporte hecho con el precio anterior se muestra como monto');
  assert.equal(resumenAporte(18000), '3 tés ($18.000 COP)');
  assert.equal(resumenAporte(15000), '$15.000 COP');
});

test('el monto es un entero de pesos dentro de los límites; nunca se redondea ni se convierte', () => {
  for (const amount of [APORTE_MIN, TE, 15000, APORTE_MAX]) {
    const r = checkAporte({...persona, amount});
    assert.ok(r.ok && r.value.amount === amount, String(amount));
  }
  const codigo = (amount: unknown) => { const r = checkAporte({...persona, amount}); return r.ok ? 'ok' : r.code; };
  assert.equal(codigo(APORTE_MIN - 1), 'amount_too_low');
  assert.equal(codigo(0), 'amount_too_low');
  assert.equal(codigo(-4000), 'amount_too_low');
  assert.equal(codigo(APORTE_MAX + 1), 'amount_too_high');
  for (const malo of ['4000', 4000.5, NaN, Infinity, null, undefined, [4000], true]) assert.equal(codigo(malo), 'invalid_amount', String(malo));
});

test('nombre y correo son lo único que se pide; se limpian y se validan', () => {
  const r = checkAporte({nombre: '  Ana   Pérez ', email: ' ana@example.invalid ', amount: TE, locale: 'en'});
  assert.deepEqual(r, {ok: true, value: {amount: TE, nombre: 'Ana Pérez', email: 'ana@example.invalid', locale: 'en'}});
  const codigo = (b: unknown) => { const x = checkAporte(b); return x.ok ? 'ok' : x.code; };
  assert.equal(codigo({...persona, nombre: ' ', amount: TE}), 'missing_name');
  assert.equal(codigo({...persona, nombre: 'x'.repeat(121), amount: TE}), 'missing_name');
  assert.equal(codigo({...persona, email: 'ana@', amount: TE}), 'invalid_email');
  for (const b of [null, [], 'x', 5]) assert.equal(codigo(b), 'invalid_request');
  const otro = checkAporte({...persona, amount: TE, locale: 'fr'});
  assert.ok(otro.ok && otro.value.locale === 'es');
});

test('solo una referencia aporte-<UUID> es un aporte: una orden de reserva nunca entra por aquí', () => {
  assert.ok(esRefDeAporte(REF));
  for (const no of ['event-11111111-2222-4333-8444-555555555555', 'aporte-1', 'aporte-', `${REF}x`, ` ${REF}`, '', null, 5]) assert.equal(esRefDeAporte(no), false, String(no));
});

// --- POST /api/aportes ---

test('crear un aporte lo guarda pendiente y firma exactamente el monto guardado', async () => {
  const h = harness();
  const r = await h.crear({...persona, amount: 3 * TE, locale: 'en', origen: 'Instagram · entró por /donar'});
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const p = await json(r);
  assert.ok(esRefDeAporte(p.orderId));
  assert.ok(p.orderId.length < 60, 'Bold limita la referencia a 60 caracteres');
  assert.equal(p.amount, 18000); assert.equal(p.currency, 'COP');
  assert.equal(p.integritySignature, createHash('sha256').update(`${p.orderId}18000COP${SECRET}`).digest('hex'));
  assert.equal(p.apiKey, 'dummy-identity-key');
  assert.equal(p.redirectionUrl, 'https://varsana.com/en/donar/gracias');
  assert.doesNotMatch(JSON.stringify(p), new RegExp(SECRET), 'la llave secreta nunca sale del servidor');
  const [fila] = h.db.rows();
  assert.deepEqual([fila.bold_order_id, fila.amount, fila.currency, fila.status, fila.donor_name, fila.donor_email, fila.locale, fila.origen],
    [p.orderId, 18000, 'COP', 'pending', 'Ana Pérez', 'ana@example.invalid', 'en', 'Instagram · entró por /donar']);
  assert.equal(h.db.rows('orders').length, 0, 'un aporte no crea una orden de reserva');
  assert.equal(h.db.rows('inventory').length, 0, 'un aporte no toca cupos');
  assert.deepEqual(h.sent, [], 'nada se avisa antes de que Bold confirme');
});

test('lo que no es un aporte válido no guarda nada', async () => {
  const h = harness();
  const ok = {...persona, amount: TE};
  const casos: [unknown, Record<string, string> | undefined, number, string][] = [
    [ok, {'content-type': 'application/json'}, 403, 'forbidden_origin'],
    [ok, {origin: 'https://otro.example', 'content-type': 'application/json'}, 403, 'forbidden_origin'],
    [ok, {origin: 'https://varsana.com', 'content-type': 'text/plain'}, 415, 'invalid_request'],
    [{...ok, amount: 500}, undefined, 400, 'amount_too_low'],
    [{...ok, amount: '4000'}, undefined, 400, 'invalid_amount'],
    [{...ok, email: 'x'}, undefined, 400, 'invalid_email'],
    [{...ok, nombre: ''}, undefined, 400, 'missing_name'],
    [{...ok, website: 'https://spam.example'}, undefined, 400, 'invalid_request'],
    [[], undefined, 400, 'invalid_request'],
  ];
  for (const [body, headers, status, code] of casos) {
    const r = await h.crear(body, headers);
    assert.equal(r.status, status, code); assert.equal((await json(r)).code, code);
  }
  assert.equal(h.db.rows().length, 0);
});

test('sin llaves de Bold no se guarda el aporte', async () => {
  for (const config of [{BOLD_SECRET_KEY: ''}, {BOLD_API_KEY: undefined}, {BOLD_ENVIRONMENT: 'staging'}]) {
    const h = harness(config);
    const r = await h.crear({...persona, amount: TE});
    assert.equal(r.status, 503); assert.equal((await json(r)).code, 'payment_unavailable');
    assert.equal(h.db.rows().length, 0);
  }
});

test('el estado se lee de D1, sin caché, y solo para referencias de aporte', async () => {
  const h = harness(); h.seed('pending');
  for (const [ref, status] of [[REF, 'pending'], ['aporte-00000000-0000-4000-8000-000000000000', 'not_found'], ['order-1', 'not_found'], ['', 'not_found']]) {
    const r = await h.estado(ref);
    assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await r.json(), {status});
  }
});

// --- Webhook de Bold ---

test('aprobado: pasa a paid y avisa una sola vez (Telegram, correo, CRM, Umami)', async () => {
  const h = harness(); h.seed();
  assert.equal((await h.bold()).status, 200);
  const [fila] = h.db.rows();
  assert.deepEqual([fila.status, fila.bold_tx_status], ['paid', 'approved']);
  assert.deepEqual(h.canales(), ['telegram', 'correo', 'opsroom:APORTES:aporte', 'umami']);
  const [telegram, correo, opsroom, umami] = h.sent;
  assert.equal(telegram.text, 'aporte:3 tés ($18.000 COP)');
  assert.deepEqual([correo.to, correo.id], ['ana@example.invalid', fila.id]);
  // Los objetos nacen en otro contexto (vm): se comparan por valor.
  assert.deepEqual(JSON.parse(JSON.stringify(correo.props)), {kind: 'aporte', locale: 'es', nombre: 'Ana Pérez', monto: 18000, tes: 3});
  assert.equal(opsroom.p.correo, 'ana@example.invalid');
  assert.match(opsroom.p.nota, /Aporte: 3 tés \(\$18\.000 COP\)/);
  assert.match(opsroom.p.nota, /Llegó desde: Instagram/);
  assert.match(opsroom.p.nota, /Agradecimiento automático enviado desde el sitio: «Gracias por tu aporte — Varsana»/);
  assert.equal('tarea' in opsroom.p, false, 'un aporte corriente no le deja tarea a nadie');
  assert.deepEqual(JSON.parse(JSON.stringify([umami.nombre, umami.datos])), ['aporte-recibido', {monto: 18000, tes: 3}]);

  // Bold reintenta o duplica: no se agradece dos veces.
  const otra = await h.bold();
  assert.equal(otra.status, 200); assert.equal((await json(otra)).reason, 'already_paid');
  assert.equal(h.sent.length, 4);
});

test('una firma inválida no toca el aporte', async () => {
  const h = harness(); h.seed();
  assert.equal((await h.bold('SALE_APPROVED', 3 * TE, 'COP', 'a'.repeat(64))).status, 401);
  assert.equal(h.db.rows()[0].status, 'pending'); assert.deepEqual(h.sent, []);
});

test('monto o moneda distintos a lo guardado: no se da por pagado y se revisa una sola vez', async () => {
  for (const [total, currency] of [[TE, 'COP'], [3 * TE, 'USD'], [3 * TE + 1, 'COP']] as [number, string][]) {
    const h = harness(); h.seed();
    assert.equal((await h.bold('SALE_APPROVED', total, currency)).status, 409);
    assert.deepEqual([h.db.rows()[0].status, h.db.rows()[0].bold_tx_status], ['pending', 'review']);
    assert.deepEqual(h.canales(), ['telegram', 'opsroom:VENTAS:revision']);
    assert.equal((await h.bold('SALE_APPROVED', total, currency)).status, 409);
    assert.equal(h.sent.length, 2, 'Bold reintenta: el aviso no se repite');
  }
});

test('rechazado: queda failed sin avisos; un pago ya recibido no se degrada', async () => {
  const h = harness(); h.seed();
  assert.equal((await h.bold('SALE_REJECTED')).status, 200);
  assert.deepEqual([h.db.rows()[0].status, h.db.rows()[0].bold_tx_status], ['failed', 'declined']);
  assert.deepEqual(h.sent, []);
  assert.equal((await json(await h.bold('SALE_REJECTED'))).reason, 'already_failed');

  const pagado = harness(); pagado.seed('paid');
  assert.equal((await json(await pagado.bold('SALE_REJECTED'))).reason, 'already_paid');
  assert.equal(pagado.db.rows()[0].status, 'paid');
});

test('aprobado después de un rechazo se acepta: no hay cupos que alguien más haya tomado', async () => {
  const h = harness(); h.seed('failed');
  assert.equal((await h.bold()).status, 200);
  assert.equal(h.db.rows()[0].status, 'paid');
  assert.deepEqual(h.canales(), ['telegram', 'correo', 'opsroom:APORTES:aporte', 'umami']);
});

test('un aviso de Bold para un aporte que no existe no crea nada', async () => {
  const h = harness();
  const r = await h.bold();
  assert.equal(r.status, 200); assert.equal((await json(r)).reason, 'order_not_found');
  assert.equal(h.db.rows().length, 0); assert.deepEqual(h.sent, []);
});

test('si el agradecimiento falla, el aporte queda pagado y el equipo recibe la tarea de agradecer', async () => {
  const h = harness(); h.seed('pending', 3 * TE, 'en'); h.setEmailFailure();
  assert.equal((await h.bold()).status, 200);
  assert.equal(h.db.rows()[0].status, 'paid');
  const opsroom = h.sent.find((s) => s.canal === 'opsroom');
  assert.match(opsroom.p.nota, /No se pudo enviar el agradecimiento automático/);
  assert.match(opsroom.p.tarea, /^Agradecer a Ana Pérez en ana@example\.invalid \(en inglés\): hizo un aporte y no le llegó el agradecimiento automático\./);
});

test('un aporte alto deja una tarea para agradecer en persona', async () => {
  const h = harness(); h.seed('pending', APORTE_ALTO);
  assert.equal((await h.bold('SALE_APPROVED', APORTE_ALTO)).status, 200);
  const opsroom = h.sent.find((s) => s.canal === 'opsroom');
  assert.match(opsroom.p.tarea, /^Agradecer en persona a Ana Pérez/);
  assert.match(opsroom.p.titulo, /^Aporte · Ana Pérez · \$500\.000 COP$/);
});

// --- Textos ---

test('el agradecimiento dice cuánto se recibió y que no es un certificado de donación', () => {
  const es = acknowledgementCopy({kind: 'aporte', locale: 'es', nombre: 'Ana', monto: 18000, tes: 3});
  assert.equal(es.subject, 'Gracias por tu aporte — Varsana');
  assert.match(es.parrafos[0], /^Gracias por invitarnos 3 tés\. Recibimos tu aporte de \$18\.000 COP\.$/);
  assert.match(es.parrafos.join(' '), /No es un certificado de donación para efectos tributarios/);
  assert.match(acknowledgementCopy({kind: 'aporte', locale: 'es', nombre: 'Ana', monto: 4000, tes: 1}).parrafos[0], /invitarnos un té\./);
  assert.match(acknowledgementCopy({kind: 'aporte', locale: 'es', nombre: 'Ana', monto: 15000, tes: null}).parrafos[0], /^Gracias\. Recibimos tu aporte de \$15\.000 COP\.$/);
  const en = acknowledgementCopy({kind: 'aporte', locale: 'en', nombre: 'Ana', monto: 4000, tes: 1});
  assert.match(en.parrafos[0], /a cup of tea\. We received your contribution of \$4\.000 COP\./);
  assert.match(en.parrafos.join(' '), /not a donation certificate for tax purposes/);
});

test('la página habla de aportes y no promete certificado ni deducción', () => {
  const pagina = read('src/pages/donar.astro');
  assert.match(pagina, /<AporteForm client:visible/);
  assert.doesNotMatch(pagina, /PUBLIC_DONATION_URL|href=\{?['"]#['"]/, 'el botón muerto ya no existe');
  for (const d of [donarEs, donarEn]) {
    assert.match(d.form.note, /certificado de donación|donation certificate/);
    assert.deepEqual(Object.keys(d.form.errors).sort(), Object.keys(donarEs.form.errors).sort());
  }
  const visibles = JSON.stringify([donarEs.form, donarEs.gracias]).replace(donarEs.form.note, '');
  assert.doesNotMatch(visibles, /donaci|donar|deducible/i);
  const traducciones = read('src/i18n/translations.ts');
  const bloque = traducciones.slice(traducciones.indexOf("title: 'Invítanos un té | Varsana"), traducciones.indexOf("ctaBannerMore: 'Conoce más'"));
  assert.ok(bloque.length > 200);
  assert.doesNotMatch(bloque, /donaci|Dona |deducible/i);
});

test('el precio del té sale de una sola constante: ningún texto lo escribe a mano', () => {
  const textos = read('src/i18n/translations.ts') + read('src/i18n/dictionaries/donarPage.ts');
  assert.doesNotMatch(textos, /té cuesta \$\d|tea is \$\d/);
  assert.match(textos, /Un té cuesta \{te\}/); assert.match(textos, /A cup of tea is \{te\} COP/);
  assert.match(read('src/pages/donar.astro'), /replace\('\{te\}', pesos\(TE\)\)/);
});

test('nombre y correo llevan name y autocomplete para que el navegador ofrezca lo guardado', () => {
  const form = read('src/components/AporteForm.tsx');
  assert.match(form, /id="aporte-email" name="email" type="email"[^>]*autoComplete="email"/);
  assert.match(form, /id="aporte-nombre" name="name" type="text"[^>]*autoComplete="name"/);
});

test('la invitación al aporte aparece tras un pago confirmado y al pie del blog, con el precio de la constante', () => {
  const exito = read('src/pages/pago/exito.astro');
  assert.match(exito, /\{orderStatus === 'paid' && \(\s*<div[^>]*data-invitacion-aporte/, 'solo con el pago confirmado');
  const blog = read('src/pages/blog/[slug].astro');
  for (const pagina of [exito, blog]) {
    assert.match(pagina, /href=\{l\('\/donar#donar'\)\}/);
    assert.match(pagina, /replace\('\{te\}', pesos\(TE\)\)/);
    assert.match(pagina, /data-umami-event="aporte-invitacion"/);
  }
});

test('el té que se suma a una reserva sale aparte de las entradas en /api/reservas', () => {
  const api = read('src/pages/api/reservas.ts');
  assert.match(api, /entradas: parseJsonList\(o\.ticket_details\)\.filter\(\(e\) => !esLineaDeAporte\(e\)\)/);
  assert.match(api, /aporte: parseJsonList\(o\.ticket_details\)\.filter\(esLineaDeAporte\)/);
  const boton = read('src/components/BoldPaymentButton.tsx');
  assert.match(boton, /const \[conTe, setConTe\] = useState\(false\)/, 'nunca viene marcado');
  assert.match(boton, /aporteTes: conTe \? 1 : 0/);
});

test('el retorno de Bold muestra solo lo guardado en D1 y no se indexa', () => {
  const gracias = read('src/pages/donar/gracias.astro');
  assert.match(gracias, /FROM donations WHERE bold_order_id = \?/);
  assert.doesNotMatch(gracias, /searchParams\.get\('bold-tx-status'\)/);
  assert.match(gracias, /<Layout[^>]* noindex>/);
  assert.match(read('src/lib/suspension.ts'), /donar\\\/gracias/);
});

test('la migración y el esquema declaran la misma tabla de aportes', () => {
  // Hasta su último índice: después del bloque de aportes el esquema puede seguir (índice de pago del voluntariado).
  const FIN = 'ON donations(created_at);';
  const tabla = (s: string) => s.slice(s.indexOf('CREATE TABLE IF NOT EXISTS donations'), s.indexOf(FIN) + FIN.length);
  assert.equal(tabla(read('db/schema.sql')).trim(), tabla(read('db/migrations/0008_donations.sql')).trim());
});
