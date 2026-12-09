import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildOpsroomTask, validate, type ChangeRequestInput } from '../src/lib/change-requests';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function input(fields: Record<string, unknown>): ChangeRequestInput {
  const r = validate(fields);
  assert.ok(r.ok);
  return r.value;
}

test('la tarea lleva código, título y cuerpo en texto plano', () => {
  const v = input({ description: 'Cambiar la foto del parador. La actual tiene marca de agua.', requester_name: 'Gopi', page: '/parador' });
  const t = buildOpsroomTask(v, 'VC-261208-01', [
    { key: 'k', name: 'foto.jpg', type: 'image/jpeg', size: 2048, url: 'https://varsana-co.iaforchange.workers.dev/api/change-requests/attachments/k' },
  ]);
  assert.equal(t.codigo, 'VC-261208-01');
  assert.ok(t.titulo.startsWith('VC-261208-01 · '));
  assert.match(t.cuerpo, /Solicita: Gopi/);
  assert.match(t.cuerpo, /En el sitio: \/parador/);
  assert.match(t.cuerpo, /- foto\.jpg: https:\/\//);
  assert.doesNotMatch(t.cuerpo + t.titulo, /<[a-z]/i);
  assert.doesNotMatch(t.cuerpo, /\n\n\n/);
});

test('prioridad alta o urgente se ve en el título', () => {
  const t = buildOpsroomTask(input({ description: 'Precio mal publicado', priority: 'urgente' }), 'VC-261208-02');
  assert.match(t.titulo, /\[urgente\]/);
});

test('respeta los límites de la tarea del CRM', () => {
  const t = buildOpsroomTask(input({ description: 'x'.repeat(4000), title: 'y'.repeat(160) }), 'VC-261208-03');
  assert.ok(t.titulo.length <= 300);
  assert.ok(t.cuerpo.length <= 8000);
});

test('el POST avisa a Telegram y a Opsroom sin que un fallo bloquee al otro', () => {
  const api = read('src/pages/api/change-requests.ts');
  assert.match(api, /Promise\.allSettled\(\[\s*sendTelegramMessage\([\s\S]*postToOpsroomFlow\('SOLICITUDES', \{ \.\.\.buildOpsroomTask/);
  assert.match(read('src/lib/opsroom.ts'), /'x-flujo-clave': key/);
});

test('el chat y el webhook apuntan a Opsroom Varsana, no al gateway retirado', () => {
  const w = read('wrangler.jsonc');
  assert.match(w, /"PUBLIC_HERMES_WS_URL": "wss:\/\/varsana\.controlresearchai\.com\/e\/varsana\/chatweb"/);
  assert.match(w, /"OPSROOM_SOLICITUDES_URL": "https:\/\/varsana\.controlresearchai\.com\/e\/varsana\/api\/flujos\/webhook\//);
  assert.doesNotMatch(w, /syberloop/);
  assert.doesNotMatch(w, /OPSROOM_SOLICITUDES_CLAVE/);
});
