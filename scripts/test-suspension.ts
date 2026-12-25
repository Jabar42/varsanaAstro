import test from 'node:test';
import assert from 'node:assert/strict';
import { SITIO_SUSPENDIDO, estaSuspendida, respuestaDeSuspension } from '../src/lib/suspension';

test('suspensión: las páginas muestran el aviso; pagos en curso, API y archivos siguen', { skip: !SITIO_SUSPENDIDO }, async () => {
  for (const p of ['/', '/en', '/events', '/events/algo', '/en/pasadias', '/voluntariado/postular', '/solicitud-cambios', '/pago', '/pago/otra']) {
    assert.equal(estaSuspendida(p), true, p);
  }
  for (const p of ['/api/webhook/bold', '/api/order-status', '/api/verify-payment', '/api/reservas', '/pago/exito', '/en/pago/exito', '/_astro/x.js', '/logo/favicon.svg', '/robots.txt', '/sitemap.xml']) {
    assert.equal(estaSuspendida(p), false, p);
  }
  const r = respuestaDeSuspension();
  assert.equal(r.status, 503);
  assert.match(await r.text(), /Sitio suspendido temporalmente/);
});
