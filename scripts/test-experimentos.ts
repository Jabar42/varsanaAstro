import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  EXPERIMENTOS, type Experimento, asignar, datosDeExperimentos, escribirAsignacion, experimentosSanos, expuestos,
  leerAsignacion, manifiesto, variante,
} from '../src/lib/experimentos';

const boton: Experimento = { id: 'boton-pasadias', pregunta: '¿Qué texto del botón lleva a más pagos?', variantes: ['reservar', 'quiero-ir'], meta: 'checkout', paginas: ['/pasadias/*'], desde: '2026-12-18', activo: true };
const inicio: Experimento = { id: 'portada', pregunta: '¿Qué foto de portada?', variantes: ['a', 'b', 'c'], meta: 'whatsapp', paginas: ['/'], desde: '2026-12-18', activo: true };
const viejo: Experimento = { ...boton, id: 'viejo', activo: false };
const lista = [boton, inicio, viejo];

test('la cookie se lee y se escribe sin perder nada, e ignora lo mal formado', () => {
  assert.deepEqual(leerAsignacion('boton-pasadias~quiero-ir.portada~b'), { 'boton-pasadias': 'quiero-ir', portada: 'b' });
  assert.deepEqual(leerAsignacion('x~.~y.A~b.<script>~1.ok~si'), { ok: 'si' });
  assert.equal(escribirAsignacion({ a: '1', b: '2' }), 'a~1.b~2');
});

test('reparte al azar solo los activos, recuerda la variante y saca los terminados', () => {
  const nuevo = asignar(undefined, lista, () => 0.99);
  assert.deepEqual(nuevo.variantes, { 'boton-pasadias': 'quiero-ir', portada: 'c' });
  assert.equal(nuevo.cookie, 'boton-pasadias~quiero-ir.portada~c');
  const vuelve = asignar('boton-pasadias~quiero-ir.portada~c', lista, () => 0);
  assert.deepEqual(vuelve.variantes, { 'boton-pasadias': 'quiero-ir', portada: 'c' }, 'quien vuelve ve lo mismo');
  assert.equal(vuelve.cookie, null, 'sin cambios no se reescribe la cookie');
  const limpia = asignar('boton-pasadias~quiero-ir.portada~zz.viejo~reservar', lista, () => 0);
  assert.deepEqual(limpia.variantes, { 'boton-pasadias': 'quiero-ir', portada: 'a' }, 'variante que no existe: se vuelve a sortear');
  assert.equal(limpia.cookie, 'boton-pasadias~quiero-ir.portada~a');
  assert.equal(asignar('viejo~reservar', [viejo]).cookie, '', 'sin experimentos activos la cookie se borra');
  assert.equal(asignar(undefined, []).cookie, null);
});

test('el reparto es parejo', () => {
  const n = { reservar: 0, 'quiero-ir': 0 } as Record<string, number>;
  for (let i = 0; i < 4000; i++) n[asignar(undefined, [boton]).variantes['boton-pasadias']]++;
  assert.ok(Math.abs(n.reservar - 2000) < 200, JSON.stringify(n));
});

test('solo se expone en sus páginas, en español y en inglés', () => {
  const v = { 'boton-pasadias': 'quiero-ir', portada: 'b' };
  assert.deepEqual(expuestos('/pasadias', v, lista), { 'boton-pasadias': 'quiero-ir' });
  assert.deepEqual(expuestos('/en/pasadias/pasadia-detox', v, lista), { 'boton-pasadias': 'quiero-ir' });
  assert.deepEqual(expuestos('/pasadias-viejas', v, lista), {});
  assert.deepEqual(expuestos('/', v, lista), { portada: 'b' });
  assert.deepEqual(expuestos('/en', v, lista), { portada: 'b' });
  assert.deepEqual(expuestos('/nosotros', v, lista), {});
});

test('la página ve su variante, o la de control si no hubo reparto', () => {
  assert.equal(variante({ locals: { variantes: { 'boton-pasadias': 'quiero-ir' } } }, 'boton-pasadias', lista), 'quiero-ir');
  assert.equal(variante({ locals: {} }, 'boton-pasadias', lista), 'reservar');
  assert.throws(() => variante({ locals: {} }, 'no-existe', lista));
});

test('lo que manda el navegador al pagar se limpia: solo experimentos y variantes que existen', () => {
  assert.equal(experimentosSanos('boton-pasadias~quiero-ir.portada~zz.otro~x', lista), 'boton-pasadias~quiero-ir');
  assert.equal(experimentosSanos('viejo~reservar', lista), 'viejo~reservar', 'un experimento terminado sigue atribuyendo');
  assert.equal(experimentosSanos('', lista), null);
  assert.equal(experimentosSanos(42, lista), null);
  assert.equal(experimentosSanos('a'.repeat(500), lista), null);
  assert.deepEqual(datosDeExperimentos('boton-pasadias~quiero-ir'), { 'exp_boton-pasadias': 'quiero-ir' });
});

test('/api/experimentos publica los experimentos del código, con ids y variantes que Umami acepta', () => {
  assert.deepEqual(manifiesto(EXPERIMENTOS).map((e) => e.id), EXPERIMENTOS.map((e) => e.id));
  assert.deepEqual(Object.keys(manifiesto(EXPERIMENTOS)[0] ?? { id: 0, pregunta: 0, variantes: 0, meta: 0, desde: 0, activo: 0 }), ['id', 'pregunta', 'variantes', 'meta', 'desde', 'activo']);
  for (const e of EXPERIMENTOS) {
    assert.match(e.id, /^[a-z0-9][a-z0-9-]{0,39}$/);
    assert.ok(e.variantes.length >= 2 && e.variantes.every((v) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(v)));
    assert.match(e.desde, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('«precio-pareja» se ve en el inicio y en la lista de eventos, no en la ficha de un evento', () => {
  const v = { 'precio-pareja': 'total-pareja' };
  assert.deepEqual(expuestos('/', v), v);
  assert.deepEqual(expuestos('/events', v), v);
  assert.deepEqual(expuestos('/en/events', v), v);
  assert.deepEqual(expuestos('/events/exhala-el-arte-de-soltar', v), {}, 'la ficha no muestra la tarjeta');
  assert.deepEqual(expuestos('/pasadias', v), {});
});
