import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { runInNewContext } from 'node:vm';

// src/lib/opsroom.ts importa cloudflare:workers: se carga con un env vacío.
const src = ts.transpileModule(readFileSync(new URL('../src/lib/opsroom.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod: any = {};
runInNewContext(src, { exports: mod, require: (id: string) => (id === 'cloudflare:workers' ? { env: {} } : null), console });
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const sale = {
  bold_order_id: 'pasadia-1234', customer_name: 'Ana Pérez', customer_email: 'ana@example.invalid',
  customer_phone: '+57 3001234567', content_title: 'Pasadía Básico', content_type: 'pasadia' as const,
  event_date: '2027-01-10', quantity: 2, amount: 70000, ticket_details: [{ label: 'General', quantity: 2, amount: 35000 }],
};

test('la venta lleva comprador para el CRM y una tarea legible', () => {
  const t = mod.buildSaleTask(sale);
  assert.equal(t.nota, t.cuerpo, 'la nota del lead lleva el detalle de la compra');
  assert.match(t.tarea, /^Preparar la reserva de .+ficha del CRM\.$/);
  assert.equal(t.tipo, 'venta');
  assert.equal(t.titulo, 'Venta Bold · Pasadía Básico · 2027-01-10 · 2 cupos');
  assert.deepEqual([t.nombre, t.correo, t.telefono], ['Ana Pérez', 'ana@example.invalid', '+57 3001234567']);
  assert.match(t.cuerpo, /General × 2 \(\$35\.000 COP c\/u\)/);
  assert.match(t.cuerpo, /Total: \$70\.000 COP/);
  assert.match(t.cuerpo, /Orden: pasadia-1234/);
});

test('la nota dice si la confirmación salió; si no, la tarea pide escribirle', () => {
  const ok = mod.buildSaleTask(sale, { enviado: true, asunto: 'Confirmación de tu pasadía: Pasadía Básico' });
  assert.match(ok.nota, /Confirmación enviada desde el sitio: «Confirmación de tu pasadía: Pasadía Básico»\./);
  assert.doesNotMatch(ok.nota, /ya recibió/);
  assert.doesNotMatch(ok.tarea, /escríbele/);
  const mal = mod.buildSaleTask(sale, { enviado: false });
  assert.match(mal.nota, /No se pudo enviar el correo de confirmación/);
  assert.match(mal.tarea, /No le llegó la confirmación: escríbele tú\.$/);
});

test('el mensaje de contacto anota el acuse en la nota del lead', () => {
  const c = { nombre: 'Ana', email: 'ana@example.invalid', mensaje: 'Hola', locale: 'es' };
  assert.doesNotMatch(mod.buildContactTask(c).nota, /acuse/i);
  const ok = mod.buildContactTask({ ...c, acuse: { enviado: true, asunto: 'Recibimos tu mensaje — Varsana' } });
  assert.match(ok.nota, /Acuse automático enviado desde el sitio: «Recibimos tu mensaje — Varsana»/);
  const mal = mod.buildContactTask({ ...c, acuse: { enviado: false } });
  assert.match(mal.nota, /la persona no sabe que recibimos su mensaje/);
  assert.match(mal.tarea, /escríbele tú\.$/);
});

test('el acuse cuenta como primer contacto: CONTACTADO si salió, NUEVO si no, nada si no hubo acuse', () => {
  const c = { nombre: 'Ana', email: 'ana@example.invalid', mensaje: 'Hola', locale: 'es' };
  assert.equal(mod.buildContactTask({ ...c, acuse: { enviado: true, asunto: 'x' } }).etapa, 'CONTACTADO');
  assert.equal(mod.buildContactTask({ ...c, acuse: { enviado: false } }).etapa, 'NUEVO');
  assert.equal('etapa' in mod.buildContactTask(c), false);
});

test('acuseDe nunca lanza: reduce el envío a enviado o no', async () => {
  assert.deepEqual(JSON.parse(JSON.stringify(await mod.acuseDe(Promise.resolve('Asunto')))), { enviado: true, asunto: 'Asunto' });
  assert.deepEqual(JSON.parse(JSON.stringify(await mod.acuseDe(Promise.reject(new Error('Resend caído'))))), { enviado: false });
});

test('sin teléfono no aparece la línea ni falla', () => {
  const t = mod.buildSaleTask({ ...sale, customer_phone: null, quantity: 1 });
  assert.equal(t.telefono, '');
  assert.doesNotMatch(t.cuerpo, /Teléfono/);
  assert.match(t.titulo, /1 cupo$/);
});

test('la revisión dice el motivo y qué hacer', () => {
  const t = mod.buildReviewTask('event-9', 'aprobado después de un rechazo', { Cliente: 'Ana', Vacío: '' });
  assert.equal(t.tipo, 'revision');
  assert.equal(t.titulo, 'Revisar pago Bold · aprobado después de un rechazo');
  assert.match(t.cuerpo, /Orden: event-9/);
  assert.match(t.cuerpo, /Cliente: Ana/);
  assert.doesNotMatch(t.cuerpo, /Vacío/);
});

test('sin URL o clave configuradas no llama a la red', async () => {
  assert.equal(await mod.postToOpsroomFlow('VENTAS', { tipo: 'venta' }), false);
});

test('el webhook de ventas apunta a Opsroom Varsana y la clave no está en el repo', () => {
  const w = read('wrangler.jsonc');
  assert.match(w, /"OPSROOM_VENTAS_URL": "https:\/\/opsroom\.varsana\.com\/e\/varsana\/api\/flujos\/webhook\/flujo_[0-9a-f]+"/);
  assert.doesNotMatch(w, /OPSROOM_VENTAS_CLAVE/);
  assert.match(read('src/pages/api/webhook/bold.ts'), /postToOpsroomFlow\('VENTAS', buildSaleTask\(/);
});
