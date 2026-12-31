/** Actual checkout + SQL helpers against local Miniflare/workerd D1. No real bindings. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { webcrypto, createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { Miniflare } from 'miniflare';
import { parse } from 'yaml';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  .replace(/--[^\n]*/g, '').split(';').map(s => s.trim()).filter(Boolean);
const realContent = (path: string) => {
  const text = readFileSync(new URL(`../src/content/${path}.mdoc`, import.meta.url), 'utf8');
  const data = parse(text.split('---')[1]);
  // Los eventos reales ya pasaron: el checkout ahora rechaza eventos pasados, así que la prueba los mueve a 2027.
  if (data.event_start) data.event_start = new Date('2027-03-01T15:00:00Z');
  for (const price of data.prices ?? []) if (price.deadline) price.deadline = '2027-02-01';
  return data;
};
const base = { title: 'Fixture', stock_max: 10, prices: [{ label: 'Adulto', amount: 50000 }] };

test('checkout regression: actual handler and atomic D1 SQL', async t => {
  const mf = new Miniflare({ modules: true, script: 'export default {fetch(){return new Response("fixture")}}',
    compatibilityDate: '2026-06-15', d1Databases: ['DB'], host: '127.0.0.1' });
  try {
    const db = await mf.getD1Database('DB');
    await db.batch(schema.map(sql => db.prepare(sql)));
    let data: Record<string, any> = base;
    const collections: Record<string, any[]> = {};
    const env: Record<string, unknown> = { DB: db, BOLD_API_KEY: 'fixture-public', BOLD_SECRET_KEY: 'fixture-secret' };
    const cache = new Map<string, any>();
    function load(file: string): any {
      if (cache.has(file)) return cache.get(file);
      const exports = {};
      cache.set(file, exports);
      const output = ts.transpileModule(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      const imports = (id: string): any => {
        if (id === 'cloudflare:workers') return { env };
        if (id === 'astro:content') return { getEntry: async () => ({ data }), getCollection: async (c: string) => collections[c] ?? [] };
        if (id.startsWith('@/')) return load(id.slice(2) + '.ts');
        if (id.startsWith('node:')) return require(id);
        throw new Error(`Unexpected import: ${id}`);
      };
      runInNewContext(output, { exports, require: imports, Buffer, URL, Request, Response,
        crypto: webcrypto, console: { error() {} } });
      return exports;
    }
    const post = load('src/pages/api/checkout.ts').POST;
    const reset = async (next = base) => {
      await db.batch([db.prepare('DELETE FROM orders'), db.prepare('DELETE FROM inventory')]);
      data = next;
    };
    const send = async (tickets: unknown = [{ label: 'Adulto', quantity: 2 }], contentType = 'pasadia') => {
      const response: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' }, body: JSON.stringify({ contentType, contentId: 'fixture', eventDate: '2027-01-10',
          tickets, customerData: { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' } }),
      }) });
      return { status: response.status, payload: await response.json() as any };
    };
    const state = async () => ({
      orders: (await db.prepare('SELECT * FROM orders').all()).results,
      inventory: (await db.prepare('SELECT * FROM inventory').all()).results,
    });

    await t.test('real temazcal duplicate-label volume tier signs and stores 400000, not 460000', async () => {
      await reset(realContent('events/temazcal-abundancia-consciente'));
      const result = await send([{ label: 'General', quantity: 2, amount: 1 }], 'event');
      assert.equal(result.status, 200);
      assert.equal(result.payload.amount, 400000);
      assert.equal(result.payload.integritySignature, createHash('sha256').update(`${result.payload.orderId}400000COPfixture-secret`).digest('hex'));
      const snapshot = await state();
      assert.equal(snapshot.orders[0].amount, 400000);
      assert.deepEqual(JSON.parse(snapshot.orders[0].ticket_details as string), [{ label: 'General', quantity: 2, amount: 200000 }]);
      assert.equal(snapshot.inventory[0].stock_reserved, 2);
    });
    await t.test('real temazcal Pareja alias follows quantity and cannot buy one discounted ticket', async () => {
      for (const slug of ['temazcal-sanacion-cosmica', 'temazcal-nuevos-comienzos', 'temazcal-limpieza-emocional', 'temazcal-un-regalo-incomparable', 'temazcal-cierre-de-ciclos', 'temazcal-constelacional-ritual-de-ano-nuevo']) {
        await reset(realContent(`events/${slug}`));
        for (const [label, quantity, expected] of [['General', 2, 400000], ['Pareja', 1, 230000], ['Pareja', 2, 400000]] as const) {
          const result = await send([{ label, quantity, amount: 1 }], 'event');
          assert.equal(result.status, 200);
          assert.equal(result.payload.amount, expected, `${slug}: ${label} x ${quantity}`);
        }
      }
      await reset(realContent('events/exhala-el-arte-de-soltar'));
      for (const [label, quantity, expected] of [['General', 1, 350000], ['General', 2, 550000], ['Pareja', 1, 350000], ['Pareja', 2, 550000]] as const) {
        const result = await send([{ label, quantity, amount: 1 }], 'event');
        assert.equal(result.status, 200);
        assert.equal(result.payload.amount, expected, `exhala: ${label} x ${quantity}`);
      }
    });
    await t.test('splitting duplicated labels or aliases cannot alter volume pricing', async () => {
      await reset(realContent('events/temazcal-abundancia-consciente'));
      assert.equal((await send([{ label: 'General', quantity: 1 }, { label: 'General', quantity: 1 }], 'event')).payload.amount, 400000);
      await reset(realContent('events/temazcal-sanacion-cosmica'));
      assert.equal((await send([{ label: 'General', quantity: 1 }, { label: 'Pareja', quantity: 1 }], 'event')).payload.amount, 400000);
    });
    await t.test('all real pasadias retain their configured price and ignore client amount', async () => {
      for (const slug of ['basico', 'constelacional', 'detox', 'inbound', 'relax', 'viaje-del-alma']) {
        const fixture = realContent(`pasadias/pasadia-${slug}`);
        await reset(fixture);
        const result = await send([{ label: 'General', quantity: 2, amount: 1 }]);
        assert.equal(result.status, 200);
        assert.equal(result.payload.amount, fixture.prices[0].amount * 2);
      }
    });
    await t.test('real retiro independent Preventa, General, Pareja labels retain separate amounts', async () => {
      await reset(realContent('events/retiro-yoga-fin-de-semana'));
      const result = await send([{ label: 'Preventa', quantity: 1 }, { label: 'General', quantity: 1 }, { label: 'Pareja', quantity: 1 }], 'event');
      assert.equal(result.status, 200);
      assert.equal(result.payload.amount, 1230000);
    });
    await t.test('festival de Harijan Maharaj: ashram y cabaña por día, la cantidad es personas × días', async () => {
      await reset(realContent('events/festival-de-harijan-maharaj'));
      for (const [label, quantity, expected] of [['Ashram · por día', 1, 35000], ['Ashram · por día', 2, 70000], ['Cabaña · por día', 2, 130000], ['Cabaña · por día', 4, 260000]] as const) {
        const result = await send([{ label, quantity, amount: 1 }], 'event');
        assert.equal(result.status, 200);
        assert.equal(result.payload.amount, expected, `harijan: ${label} x ${quantity}`);
      }
      const mixto = await send([{ label: 'Ashram · por día', quantity: 2 }, { label: 'Cabaña · por día', quantity: 2 }], 'event');
      assert.equal(mixto.payload.amount, 200000);
    });
    await t.test('genuine Adulto/Niño categories keep their own quantity tiers', async () => {
      await reset({ ...base, prices: [{ label: 'Adulto', amount: 50000 }, { label: 'Niño', amount: 20000 }, { label: 'Adulto', amount: 40000, min_quantity: 2 }] } as any);
      assert.equal((await send([{ label: 'Adulto', quantity: 1 }, { label: 'Niño', quantity: 2 }])).payload.amount, 90000);
      assert.equal((await send([{ label: 'Adulto', quantity: 1 }, { label: 'Adulto', quantity: 1 }, { label: 'Niño', quantity: 1 }])).payload.amount, 100000);
    });
    await t.test('el té opcional suma su precio del servidor, va como línea aparte y no ocupa cupo', async () => {
      const conTe = async (aporteTes: unknown) => {
        const response: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' }, body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10',
            tickets: [{ label: 'Adulto', quantity: 2 }], aporteTes, customerData: { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' } }),
        }) });
        return { status: response.status, payload: await response.json() as any };
      };
      const { TE, LINEA_TE } = load('src/lib/aportes.ts');
      await reset();
      const r = await conTe(1);
      assert.equal(r.status, 200);
      assert.equal(r.payload.amount, 100000 + TE);
      assert.equal(r.payload.integritySignature, createHash('sha256').update(`${r.payload.orderId}${100000 + TE}COPfixture-secret`).digest('hex'));
      const s1 = await state();
      const order = s1.orders[0] as any;
      assert.equal(order.amount, 100000 + TE);
      assert.equal(order.quantity, 2, 'el té no cuenta como persona');
      assert.equal((s1.inventory[0] as any).stock_reserved, 2, 'el té no ocupa cupo');
      assert.deepEqual(JSON.parse(order.ticket_details), [{ label: 'Adulto', quantity: 2, amount: 50000 }, { label: LINEA_TE, quantity: 1, amount: TE, aporte: true }]);
      await reset();
      assert.equal((await conTe(0)).payload.amount, 100000);
      // el monto del té nunca lo pone el navegador: solo 0 o 1
      for (const malo of [2, -1, '1', true, 6000, null, 1.5]) assert.equal((await conTe(malo)).status, 400, String(malo));
    });
    await t.test('unmet standalone minimum fails before inventory and orders exist', async () => {
      await reset({ ...base, prices: [{ label: 'Adulto', amount: 40000, min_quantity: 2 }] } as any);
      assert.equal((await send([{ label: 'Adulto', quantity: 1 }])).status, 400);
      assert.deepEqual(await state(), { orders: [], inventory: [] });
    });
    await t.test('invalid ticket shapes and unsafe quantities cannot mutate D1', async () => {
      for (const tickets of [null, {}, 'Adulto', [null], [false], [{ label: 'Adulto', quantity: 1.5 }], [{ label: 'Adulto', quantity: 0 }], [{ label: 'Adulto', quantity: -1 }], [{ label: 'Adulto', quantity: Number.MAX_SAFE_INTEGER + 1 }], [{ label: 'Adulto', quantity: Number.MAX_SAFE_INTEGER }, { label: 'Adulto', quantity: 1 }]]) {
        await reset();
        assert.equal((await send(tickets)).status, 400, JSON.stringify(tickets));
        assert.deepEqual(await state(), { orders: [], inventory: [] });
      }
    });
    await t.test('undefined, fractional, nonpositive or unsafe prices and totals cannot mutate D1', async () => {
      for (const amount of [undefined, 0, -1, 1.5, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1]) {
        await reset({ ...base, prices: [{ label: 'Adulto', amount }] } as any);
        assert.equal((await send()).status, 400, String(amount));
        assert.deepEqual(await state(), { orders: [], inventory: [] });
      }
    });
    await t.test('failing order INSERT rolls back inventory initialization and reservation', async () => {
      await reset();
      await db.prepare("CREATE TRIGGER fixture_fail_order BEFORE INSERT ON orders BEGIN SELECT RAISE(ABORT, 'fixture insert failure'); END").run();
      try {
        assert.equal((await send()).status, 500);
        assert.deepEqual(await state(), { orders: [], inventory: [] });
      } finally { await db.prepare('DROP TRIGGER fixture_fail_order').run(); }
    });
    await t.test('failing order INSERT rolls back reservation on existing inventory', async () => {
      await reset();
      await db.prepare("INSERT INTO inventory(content_type,content_id,event_date,stock_max,stock_reserved) VALUES ('pasadia','fixture','2027-01-10',10,3)").run();
      await db.prepare("CREATE TRIGGER fixture_fail_order BEFORE INSERT ON orders BEGIN SELECT RAISE(ABORT, 'fixture insert failure'); END").run();
      try {
        assert.equal((await send()).status, 500);
        const snapshot = await state();
        assert.equal(snapshot.orders.length, 0);
        assert.equal(snapshot.inventory[0].stock_reserved, 3);
      } finally { await db.prepare('DROP TRIGGER fixture_fail_order').run(); }
    });
    await t.test('duplicate order reference constraint rolls back the second reservation', async () => {
      await reset();
      const first = await send();
      assert.equal(first.status, 200);
      await assert.rejects(() => load('src/lib/db-d1.ts').createOrderAndReserve(db, {
        orderId: first.payload.orderId, contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10',
        stockMax: 10, quantity: 2, amount: 100000, customerEmail: 'fixture@example.invalid',
        customerName: 'Fixture', ticketDetails: '[]',
      }));
      const snapshot = await state();
      assert.equal(snapshot.orders.length, 1);
      assert.equal(snapshot.inventory[0].stock_reserved, 2);
    });
    await t.test('failing inventory UPDATE rolls back initialization without an order', async () => {
      await reset();
      await db.prepare("CREATE TRIGGER fixture_fail_reservation BEFORE UPDATE ON inventory BEGIN SELECT RAISE(ABORT, 'fixture reserve failure'); END").run();
      try {
        assert.equal((await send()).status, 500);
        assert.deepEqual(await state(), { orders: [], inventory: [] });
      } finally { await db.prepare('DROP TRIGGER fixture_fail_reservation').run(); }
    });
    await t.test('insufficient initial stock creates neither inventory nor orphan orders', async () => {
      await reset({ ...base, stock_max: 1 });
      const result = await send();
      assert.equal(result.status, 409);
      assert.equal(result.payload.available, 1);
      assert.deepEqual(await state(), { orders: [], inventory: [] });
    });
    await t.test('insufficient existing stock leaves reservation unchanged and no new order', async () => {
      await reset({ ...base, stock_max: 3 });
      assert.equal((await send()).status, 200);
      const result = await send();
      assert.equal(result.status, 409);
      assert.equal(result.payload.available, 1);
      const snapshot = await state();
      assert.equal(snapshot.orders.length, 1);
      assert.equal(snapshot.inventory[0].stock_reserved, 2);
    });
    await t.test('concurrent checkouts never oversell and every reserved unit belongs to an order', async () => {
      await reset({ ...base, stock_max: 5 });
      const results = await Promise.all(Array.from({ length: 8 }, () => send()));
      assert.equal(results.filter(r => r.status === 200).length, 2);
      assert.equal(results.filter(r => r.status === 409).length, 6);
      const snapshot = await state();
      assert.equal(snapshot.orders.length, 2);
      assert.equal(snapshot.inventory[0].stock_reserved, 4);
      assert.equal(snapshot.orders.reduce((sum, order) => sum + Number(order.quantity), 0), snapshot.inventory[0].stock_reserved);
    });
    await t.test('abandoned pending orders expire and return their seats in the same transaction', async () => {
      await reset({ ...base, stock_max: 4 } as any);
      assert.equal((await send([{ label: 'Adulto', quantity: 3 }])).status, 200);
      // Sin expirar: solo queda 1 cupo.
      assert.equal((await send([{ label: 'Adulto', quantity: 2 }])).status, 409);
      // La orden se abandonó hace más de PENDING_ORDER_TTL_MINUTES (120): sus 3 cupos vuelven.
      await db.prepare("UPDATE orders SET created_at = datetime('now', '-121 minutes')").run();
      const fresh = await send([{ label: 'Adulto', quantity: 2 }]);
      assert.equal(fresh.status, 200);
      const snapshot = await state();
      const byStatus = Object.fromEntries(snapshot.orders.map((o: any) => [o.status, o]));
      assert.equal(byStatus.expired.quantity, 3);
      assert.equal(byStatus.expired.bold_tx_status, 'expired');
      assert.equal(byStatus.pending.bold_order_id, fresh.payload.orderId);
      assert.equal(snapshot.inventory[0].stock_reserved, 2);
    });
    await t.test('recent pending, paid and other-date orders are never expired', async () => {
      await reset({ ...base, stock_max: 10 } as any);
      assert.equal((await send([{ label: 'Adulto', quantity: 2 }])).status, 200);
      await db.prepare("UPDATE orders SET status = 'paid', created_at = datetime('now', '-3 days')").run();
      assert.equal((await send([{ label: 'Adulto', quantity: 1 }])).status, 200);
      await db.prepare("UPDATE orders SET event_date = '2027-01-11', created_at = datetime('now', '-3 days') WHERE status = 'pending'").run();
      await db.prepare("INSERT INTO inventory (content_type, content_id, event_date, stock_max, stock_reserved) VALUES ('pasadia', 'fixture', '2027-01-11', 10, 1)").run();
      assert.equal((await send([{ label: 'Adulto', quantity: 1 }])).status, 200);
      const snapshot = await state();
      assert.deepEqual(snapshot.orders.map((o: any) => o.status).sort(), ['paid', 'pending', 'pending']);
      const reserved = Object.fromEntries(snapshot.inventory.map((i: any) => [i.event_date, i.stock_reserved]));
      // 01-10: 2 pagados + 1 cuya fecha se movió a mano (su reserva sigue aquí) + 1 nuevo. Nada se liberó.
      assert.deepEqual(reserved, { '2027-01-10': 4, '2027-01-11': 1 });
    });
    await t.test('customer phone is stored with its dial code and sanitized', async () => {
      await reset();
      const response: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' }, body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10',
          tickets: [{ label: 'Adulto', quantity: 1 }],
          customerData: { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá', phone: '300 123-4567<script>', dialCode: '+57' } }),
      }) });
      assert.equal(response.status, 200);
      assert.equal((await state()).orders[0].customer_phone, '+57 3001234567');
    });
    await t.test('expired presale, past events and past pasadía dates are refused without touching D1', async () => {
      const retiro = realContent('events/retiro-yoga-fin-de-semana');
      await reset({ ...retiro, prices: retiro.prices.map((p: any) => (p.label === 'Preventa' ? { ...p, deadline: '2026-01-01' } : p)) });
      let r = await send([{ label: 'Preventa', quantity: 1 }], 'event');
      assert.equal(r.status, 409); assert.equal(r.payload.code, 'presale_ended');
      assert.equal((await send([{ label: 'General', quantity: 1 }], 'event')).status, 200);
      await reset({ ...retiro, event_start: new Date('2026-01-10T15:00:00Z') });
      r = await send([{ label: 'General', quantity: 1 }], 'event');
      assert.equal(r.status, 400); assert.equal(r.payload.code, 'event_past');
      await reset();
      for (const [date, code] of [
        ['2020-01-01', 'past_date'], ['2099-01-01', 'date_too_far'],
        // Días que no existen y años mal tecleados: la fecha no es válida, no «pasada».
        ['2027-02-30', 'invalid_date'], ['2027-04-31', 'invalid_date'], ['2027-02-29', 'invalid_date'],
        ['0026-06-15', 'invalid_date'], ['0266-12-06', 'invalid_date'],
      ]) {
        const res: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' },
          body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: date, tickets: [{ label: 'Adulto', quantity: 1 }],
            customerData: { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' } }) }) });
        assert.equal(res.status, 400); assert.equal(((await res.json()) as any).code, code);
      }
      assert.deepEqual((await state()).orders, []);
    });
    await t.test('one request cannot hold more than MAX_PER_ORDER seats; invalid email refused', async () => {
      await reset({ ...base, stock_max: 50 } as any);
      const r = await send([{ label: 'Adulto', quantity: 11 }]);
      assert.equal(r.status, 400); assert.equal(r.payload.code, 'too_many');
      const res: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' },
        body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10', tickets: [{ label: 'Adulto', quantity: 1 }],
          customerData: { email: 'no-es-correo', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' } }) }) });
      assert.equal(((await res.json()) as any).code, 'invalid_email');
      assert.deepEqual((await state()).orders, []);
    });
    await t.test('requests from other sites or without JSON are refused before any work', async () => {
      await reset();
      for (const headers of [{ 'Content-Type': 'application/json', Origin: 'https://evil.example' }, { 'Content-Type': 'application/json' }, { 'Content-Type': 'text/plain', Origin: 'https://varsana.com' }] as Record<string, string>[]) {
        const res: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
          method: 'POST', headers, body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10',
            tickets: [{ label: 'Adulto', quantity: 1 }], customerData: { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' } }) }) });
        assert.ok([403, 415].includes(res.status), JSON.stringify(headers));
      }
      assert.deepEqual(await state(), { orders: [], inventory: [] });
    });
    await t.test('insufficient stock answers with a code and the seats left', async () => {
      await reset({ ...base, stock_max: 3 } as any);
      const r = await send([{ label: 'Adulto', quantity: 4 }]);
      assert.equal(r.status, 409); assert.equal(r.payload.code, 'insufficient_stock'); assert.equal(r.payload.available, 3);
    });

    const buyer = { email: 'fixture@example.invalid', fullName: 'Fixture', documentType: 'CC', document: '1.020.304.050', city: 'Bogotá' };
    const sendWith = async (extra: Record<string, unknown>, customer: Record<string, unknown> = buyer, quantity = 3) => {
      const response: Response = await post({ request: new Request('https://fixture.invalid/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://varsana.com' },
        body: JSON.stringify({ contentType: 'pasadia', contentId: 'fixture', eventDate: '2027-01-10',
          tickets: [{ label: 'Adulto', quantity }], customerData: customer, ...extra }) }) });
      return { status: response.status, payload: await response.json() as any };
    };
    await t.test('document and city are required, validated and stored clean', async () => {
      await reset();
      for (const [customer, code] of [
        [{ ...buyer, documentType: undefined }, 'missing_document'], [{ ...buyer, document: '  ' }, 'missing_document'],
        [{ ...buyer, documentType: 'DNI' }, 'invalid_document'], [{ ...buyer, document: '12ab' }, 'invalid_document'],
        [{ ...buyer, document: 'AB123456' }, 'invalid_document'], [{ ...buyer, document: '1'.repeat(21) }, 'invalid_document'],
        [{ ...buyer, city: '' }, 'missing_city'], [{ ...buyer, city: '<>' }, 'missing_city'],
      ] as const) {
        const r = await sendWith({}, customer as any);
        assert.equal(r.status, 400, code); assert.equal(r.payload.code, code);
      }
      assert.deepEqual(await state(), { orders: [], inventory: [] });
      assert.equal((await sendWith({}, { ...buyer, documentType: 'PA', document: 'ab-123 456', city: '  Medellín <b> ' }, 1)).status, 200);
      const order = (await state()).orders[0] as any;
      assert.equal(order.customer_document_type, 'PA');
      assert.equal(order.customer_document, 'AB123456');
      assert.equal(order.customer_city, 'Medellín b');
      assert.equal(order.attendees, null);
      assert.equal(order.terms_accepted_at, null, 'sin la casilla marcada no se presume la aceptación');
      assert.equal(order.terms_version, null);
    });
    await t.test('the policies checkbox leaves a record: when and which version', async () => {
      await reset();
      for (const acceptedTerms of ['true', 1, false]) assert.equal((await sendWith({ acceptedTerms }, buyer, 1)).status, 200);
      assert.ok((await state()).orders.every((o: any) => o.terms_accepted_at === null && o.terms_version === null), 'solo cuenta un true');
      await reset();
      const before = Date.now();
      assert.equal((await sendWith({ acceptedTerms: true }, buyer, 1)).status, 200);
      const order = (await state()).orders[0] as any;
      assert.equal(order.terms_version, load('src/lib/legal-documents.ts').LEGAL_VERSION);
      assert.match(order.terms_version, /^\d{4}-\d{2}-\d{2}/);
      assert.ok(Date.parse(order.terms_accepted_at) >= before - 1000 && Date.parse(order.terms_accepted_at) <= Date.now() + 1000);
    });
    await t.test('companions are optional, capped at seats minus the buyer, and stored clean', async () => {
      await reset();
      for (const attendees of ['x', [1], [{ name: 5 }], [{ name: 'A' }, { name: 'B' }, { name: 'C' }]]) {
        const r = await sendWith({ attendees });
        assert.equal(r.status, 400, JSON.stringify(attendees)); assert.equal(r.payload.code, 'invalid_attendees');
      }
      assert.deepEqual(await state(), { orders: [], inventory: [] });
      assert.equal((await sendWith({ attendees: [{ name: '  Ana <i>María</i> ', document: '52.111.222' }, { name: '   ' }] })).status, 200);
      const order = (await state()).orders[0] as any;
      assert.deepEqual(JSON.parse(order.attendees), [{ name: 'Ana i María /i', document: '52111222' }]);
      assert.equal(order.quantity, 3);
    });
    await t.test('GET /api/reservas: closed without its key, lists attendees and stays with it, never health data', async () => {
      await reset();
      const get = load('src/pages/api/reservas.ts').GET;
      const token = 'fixture-token-de-al-menos-24-caracteres';
      const ask = async (query = '?desde=2027-01-01&hasta=2027-03-31', headers: Record<string, string> = { Authorization: `Bearer ${token}` }) => {
        const url = new URL(`https://fixture.invalid/api/reservas${query}`);
        const response: Response = await get({ request: new Request(url, { headers }), url });
        return { status: response.status, cache: response.headers.get('cache-control'), payload: await response.json() as any };
      };
      // Sin secret configurado, o con clave ausente, corta o equivocada: 404 y nada más.
      assert.equal((await ask()).status, 404);
      env.OPSROOM_RESERVAS_TOKEN = 'corta';
      assert.equal((await ask(undefined, { Authorization: 'Bearer corta' })).status, 404);
      env.OPSROOM_RESERVAS_TOKEN = token;
      for (const headers of [{}, { Authorization: 'Bearer otra-clave-de-al-menos-24-caracteres' }, { Authorization: token }] as Record<string, string>[]) {
        const r = await ask(undefined, headers);
        assert.equal(r.status, 404); assert.deepEqual(Object.keys(r.payload), ['error']);
      }
      assert.equal((await ask(`?desde=2027-01-01&hasta=2027-03-31&token=${token}`, {})).status, 404);
      for (const q of ['?desde=ayer', '?desde=2027-02-30&hasta=2027-03-01', '?desde=2027-03-01&hasta=2027-01-01', '?desde=2027-01-01&hasta=2027-12-31']) {
        assert.equal((await ask(q)).status, 400, q);
      }

      collections.events = [
        { id: 'retiro', data: { title: 'Retiro de yoga', stock_max: 30, event_start: new Date('2027-03-01T15:00:00Z'), event_end: new Date('2027-03-03T15:00:00Z') } },
        { id: 'en/retiro', data: { title: 'Yoga retreat', stock_max: 30, event_start: new Date('2027-03-01T15:00:00Z') } },
        { id: 'viejo', data: { title: 'Ya pasó', stock_max: 5, event_start: new Date('2026-01-01T15:00:00Z') } },
      ];
      collections.pasadias = [{ id: 'fixture', data: { title: 'Pasadía de prueba', stock_max: 10 } }];
      assert.equal((await sendWith({ attendees: [{ name: 'Ana María', document: '52111222' }] })).status, 200);
      assert.equal((await sendWith({}, { ...buyer, fullName: 'En pago' }, 1)).status, 200);
      assert.equal((await sendWith({}, { ...buyer, fullName: 'Abandonada' }, 1)).status, 200);
      assert.equal((await sendWith({}, { ...buyer, fullName: 'Fallida' }, 1)).status, 200);
      await db.prepare("UPDATE orders SET status = 'paid' WHERE quantity = 3").run();
      await db.prepare("UPDATE orders SET created_at = datetime('now', '-3 hours') WHERE customer_name = 'Abandonada'").run();
      await db.prepare("UPDATE orders SET status = 'failed' WHERE customer_name = 'Fallida'").run();
      await db.prepare(`INSERT INTO volunteer_applications (nombre, email, telefono, pais, edad, llegada, salida, noches, flexibilidad, areas, datos, locale)
        VALUES ('Vol Uno', 'vol@example.invalid', '+57 300', 'Colombia', 30, '2026-12-20', '2027-01-05', 16, 'si', '[]', '{"salud":"SECRETO-SALUD","alimentacion":"SECRETO-DIETA"}', 'es'),
               ('Vol Fuera', 'fuera@example.invalid', NULL, 'Chile', 30, '2027-06-01', '2027-06-20', 19, 'si', '[]', '{}', 'es')`).run();

      const r = await ask();
      assert.equal(r.status, 200); assert.equal(r.cache, 'no-store');
      assert.equal(r.payload.opsroom, 1); assert.equal(r.payload.completo, true);
      assert.deepEqual(r.payload.fechas.map((f: any) => `${f.tipo}|${f.id}|${f.fecha}`), ['pasadia|fixture|2027-01-10', 'evento|retiro|2027-03-01']);
      const [pasadia, retiro] = r.payload.fechas;
      assert.equal(retiro.titulo, 'Retiro de yoga'); assert.equal(retiro.termina, '2027-03-03');
      assert.equal(retiro.cupos_max, 30); assert.deepEqual(retiro.reservas, []);
      assert.equal(pasadia.titulo, 'Pasadía de prueba'); assert.equal(pasadia.cupos_max, 10);
      assert.equal(pasadia.cupos_pagados, 3); assert.equal(pasadia.cupos_en_pago, 1);
      assert.deepEqual(pasadia.reservas.map((x: any) => `${x.nombre}:${x.estado}`).sort(), ['En pago:en-pago', 'Fixture:pagada']);
      const pagada = pasadia.reservas.find((x: any) => x.estado === 'pagada');
      assert.equal(pagada.documento_tipo, 'CC'); assert.equal(pagada.documento, '1020304050'); assert.equal(pagada.ciudad, 'Bogotá');
      assert.equal(pagada.cupos, 3); assert.equal(pagada.total, 150000);
      assert.deepEqual(pagada.acompanantes, [{ name: 'Ana María', document: '52111222' }]);
      assert.deepEqual(pagada.entradas, [{ label: 'Adulto', quantity: 3, amount: 50000 }]);
      assert.deepEqual(r.payload.estadias.map((e: any) => e.nombre), ['Vol Uno']);
      assert.equal(r.payload.estadias[0].llegada, '2026-12-20');
      assert.ok(!JSON.stringify(r.payload).includes('SECRETO'), 'salud y alimentación no salen');
      // Sin rango: de hace 7 días en adelante, sin fallar.
      assert.equal((await ask('')).status, 200);
      delete env.OPSROOM_RESERVAS_TOKEN;
      await db.prepare('DELETE FROM volunteer_applications').run();
    });
  } finally { await mf.dispose(); }
});
