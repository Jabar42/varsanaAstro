/**
 * Conocimiento del agente de chat (Opsroom Varsana, plugin Atención) sacado del
 * contenido del sitio: pasadías, eventos, hospedaje, preguntas frecuentes y
 * contacto. Imprime Markdown por stdout; se pega al final de las instrucciones
 * del agente. Volver a correrlo cuando cambien precios, fechas o eventos:
 *
 *   npx tsx scripts/export-agent-knowledge.ts > /tmp/conocimiento.md
 *
 * Con --notas imprime JSON: una nota por servicio para el vault del espacio
 * `varsana` de Opsroom ({ tipo, titulo, descripcion, cuerpo, etiquetas }),
 * lista para POST /e/varsana/api/vault/notas. El agente de Atención lee las
 * carpetas servicios/, criterios/ y references/ como sus fichas.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { es as hospedaje } from '../src/i18n/dictionaries/hospedajePage';
import { es as contacto } from '../src/i18n/dictionaries/contactoPage';

const SITE = 'https://varsana.com';
const root = new URL('../src/content/', import.meta.url);

type Entry = { slug: string; data: Record<string, any>; text: string };

function load(dir: string): Entry[] {
  const base = new URL(`${dir}/`, root);
  // Solo los archivos de la raíz de la colección (español). Las traducciones
  // viven en <colección>/en/ y no son fichas del agente.
  return readdirSync(base)
    .filter((f) => f.endsWith('.mdoc') || f.endsWith('.md'))
    .map((f) => {
      const raw = readFileSync(new URL(f, base), 'utf8');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      const data = m ? (parse(m[1]) ?? {}) : {};
      return { slug: f.replace(/\.mdoc?$/, ''), data, text: plain(m ? m[2] : raw) };
    })
    .filter((e) => (e.data.locale ?? 'es') === 'es');
}

function plain(html: string): string {
  return html
    .replace(/<\/(h[1-6]|p|li|ul|ol|div)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .split('\n').map((l) => l.trim().replace(/^- •\s*/, '- ')).filter(Boolean).join('\n');
}

const cop = (n: number) => `$${n.toLocaleString('es-CO')} COP`;
const prices = (p: any[] = []) =>
  p.map((x) => `${x.label}: ${cop(x.amount)}${x.min_quantity ? ` (desde ${x.min_quantity} personas)` : ''}`).join(' · ');
const today = new Date().toISOString().slice(0, 10);
const out: string[] = [];

out.push(`# Conocimiento de Varsana Eco Yoga Aldea`, '', `Generado desde el sitio ${SITE} el ${today}. Es la única fuente de precios, fechas y servicios: no inventes lo que no está aquí.`, '');

out.push('## Contacto y ubicación', '');
out.push(`- Dirección: ${contacto.addressLine1}, ${contacto.addressLine2}, Colombia`);
out.push('- WhatsApp: +57 321 4538242 (https://wa.me/573214538242)');
out.push('- Correo: contacto@varsana.com');
out.push(`- Sitio: ${SITE} · Contacto: ${SITE}/contacto`, '');

out.push('## Pasadías', '');
for (const e of load('pasadias')) {
  const d = e.data;
  out.push(`### ${d.title}`, `${SITE}/pasadias/${e.slug}`);
  out.push(`- Precio: ${prices(d.prices)}${d.duration ? ` · Duración: ${d.duration}` : ''}${d.stock_max ? ` · Cupo: ${d.stock_max}` : ''}`);
  if (d.included_services?.length) out.push(`- Incluye: ${d.included_services.join('; ')}`);
  if (d.meeting_point) out.push(`- Punto de encuentro: ${d.meeting_point}`);
  out.push('', e.text, '');
}

out.push('## Eventos', '');
const events = load('events').sort((a, b) => String(a.data.event_start).localeCompare(String(b.data.event_start)));
const upcoming = events.filter((e) => !e.data.event_start || new Date(e.data.event_start).toISOString().slice(0, 10) >= today);
if (!upcoming.length) out.push('No hay eventos próximos publicados. Si preguntan, ofrece pasadías u hospedaje y sugiere escribir por WhatsApp para conocer la próxima fecha.', '');
for (const e of events) {
  const d = e.data;
  const date = d.event_start ? new Date(d.event_start).toISOString().slice(0, 10) : 'sin fecha';
  const past = date !== 'sin fecha' && date < today;
  out.push(`### ${d.title}${past ? ' (YA PASÓ: no ofrecer)' : ''}`, `${SITE}/events/${e.slug}`);
  out.push(`- Fecha: ${date}${d.event_end ? ` a ${new Date(d.event_end).toISOString().slice(0, 10)}` : ''} · Precio: ${prices(d.prices)}${d.stock_max ? ` · Cupo: ${d.stock_max}` : ''}`);
  if (!past) out.push('', e.text);
  out.push('');
}

out.push('## Hospedaje', '');
for (const e of load('hospedaje').sort((a, b) => (a.data.orden ?? 99) - (b.data.orden ?? 99))) {
  const d = e.data;
  out.push(`### ${d.nombre}`, `${SITE}/hospedaje/${e.slug}`);
  out.push(`- ${d.descripcion}`);
  if (d.valor_por_persona_noche) out.push(`- Valor por persona por noche: ${d.valor_por_persona_noche}`);
  if (d.num_huespedes) out.push(`- Huéspedes: ${d.num_huespedes}`);
  if (d.servicios_incluidos?.length) out.push(`- Incluye: ${d.servicios_incluidos.join('; ')}`);
  if (d.check_in_out) out.push(`- Horario: ${d.check_in_out}`);
  if (d.ten_en_cuenta) out.push(`- Ten en cuenta: ${d.ten_en_cuenta}`);
  out.push('', e.text, '');
}

out.push('## Preguntas frecuentes (hospedaje)', '');
for (const q of hospedaje.faq.items) out.push(`**${q.question}**`, q.answer, '');

type Nota = { tipo: string; titulo: string; descripcion: string; cuerpo: string; etiquetas: string[] };

function notas(): Nota[] {
  const n: Nota[] = [];
  const tidy = (l: string[]) => l.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  n.push({
    tipo: 'Reference', titulo: 'Contacto y ubicación de Varsana',
    descripcion: 'Dirección, WhatsApp, correo y sitio web de Varsana Eco Yoga Aldea.',
    etiquetas: ['contacto', 'publico'],
    cuerpo: tidy([
      `- Dirección: ${contacto.addressLine1}, ${contacto.addressLine2}, Colombia`,
      '- WhatsApp: +57 321 4538242 (https://wa.me/573214538242)',
      '- Correo: contacto@varsana.com',
      `- Sitio: ${SITE} · Contacto: ${SITE}/contacto`,
      '- Reservas y pagos: en la página de cada servicio del sitio (pago en línea con Bold).',
    ]),
  });
  for (const e of load('pasadias')) {
    const d = e.data;
    n.push({
      tipo: 'Servicio', titulo: d.title, descripcion: String(d.description ?? '').slice(0, 480),
      etiquetas: ['pasadia', 'publico'],
      cuerpo: tidy([
        `Página y reserva: ${SITE}/pasadias/${e.slug}`, '',
        `- Precio: ${prices(d.prices)}`,
        d.duration ? `- Duración: ${d.duration}` : '', d.stock_max ? `- Cupo: ${d.stock_max}` : '',
        d.included_services?.length ? `- Incluye: ${d.included_services.join('; ')}` : '',
        d.meeting_point ? `- Punto de encuentro: ${d.meeting_point}` : '', '', e.text,
      ].filter((l, i, a) => l !== '' || a[i - 1] !== '')),
    });
  }
  for (const e of load('hospedaje').sort((a, b) => (a.data.orden ?? 99) - (b.data.orden ?? 99))) {
    const d = e.data;
    n.push({
      tipo: 'Servicio', titulo: `Hospedaje ${d.nombre}`, descripcion: String(d.descripcion ?? '').slice(0, 480),
      etiquetas: ['hospedaje', 'publico'],
      cuerpo: tidy([
        `Página y reserva: ${SITE}/hospedaje/${e.slug}`, '',
        d.valor_por_persona_noche ? `- Valor por persona por noche: ${d.valor_por_persona_noche}` : '',
        d.num_huespedes ? `- Huéspedes: ${d.num_huespedes}` : '',
        d.servicios_incluidos?.length ? `- Incluye: ${d.servicios_incluidos.join('; ')}` : '',
        d.check_in_out ? `- Horario: ${d.check_in_out}` : '', d.ten_en_cuenta ? `- Ten en cuenta: ${d.ten_en_cuenta}` : '', '', e.text,
      ].filter((l, i, a) => l !== '' || a[i - 1] !== '')),
    });
  }
  const ev: string[] = [];
  if (!upcoming.length) ev.push('No hay eventos próximos publicados. Si preguntan, ofrece pasadías u hospedaje y sugiere escribir por WhatsApp para conocer la próxima fecha.', '');
  for (const e of events) {
    const d = e.data;
    const date = d.event_start ? new Date(d.event_start).toISOString().slice(0, 10) : 'sin fecha';
    const past = date !== 'sin fecha' && date < today;
    ev.push(`## ${d.title}${past ? ' (YA PASÓ: no ofrecer)' : ''}`, `${SITE}/events/${e.slug} · Fecha: ${date} · Precio: ${prices(d.prices)}`, '');
    if (!past) ev.push(e.text, '');
  }
  n.push({
    tipo: 'Servicio', titulo: 'Eventos y temazcales',
    descripcion: `Eventos publicados en el sitio, con fecha y precio (generado el ${today}).`,
    etiquetas: ['eventos', 'publico'], cuerpo: tidy(ev),
  });
  n.push({
    tipo: 'Criterio', titulo: 'Preguntas frecuentes y políticas de hospedaje',
    descripcion: 'Horarios de llegada y salida, mascotas, alimentación incluida y política de cancelación y no show.',
    etiquetas: ['politicas', 'publico'],
    cuerpo: tidy(hospedaje.faq.items.flatMap((q) => [`## ${q.question}`, q.answer, ''])),
  });
  return n;
}

if (process.argv.includes('--notas')) process.stdout.write(JSON.stringify(notas(), null, 2));
else process.stdout.write(out.join('\n').replace(/\n{3,}/g, '\n\n'));
