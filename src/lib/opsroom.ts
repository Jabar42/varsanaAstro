/**
 * Avisos a Opsroom Varsana (opsroom.varsana.com, espacio `varsana`).
 *
 * Cada aviso entra por el webhook de un flujo de Flujos: la URL va como var en
 * wrangler.jsonc y la clave (`x-flujo-clave`) como secret. Nunca lanza: lo que
 * avisa ya quedó guardado en D1, así que un fallo de Opsroom solo se registra.
 *
 * - Solicitudes de cambio: OPSROOM_SOLICITUDES_URL + OPSROOM_SOLICITUDES_CLAVE
 * - Ventas y revisiones de Bold: OPSROOM_VENTAS_URL + OPSROOM_VENTAS_CLAVE
 * - Mensajes del formulario de contacto: OPSROOM_CONTACTOS_URL + OPSROOM_CONTACTOS_CLAVE
 * - Postulaciones al voluntariado: OPSROOM_VOLUNTARIADO_URL + OPSROOM_VOLUNTARIADO_CLAVE
 * - Aportes voluntarios (/donar): OPSROOM_APORTES_URL + OPSROOM_APORTES_CLAVE
 */
import { env } from 'cloudflare:workers';
import {
  ACUERDOS, CANALES, FLEXIBILIDAD, areaLines, companyLine, copCOP, formatStay, languagesLine,
  type VolunteerApplication,
} from '@/src/lib/volunteer';
import { llegaPronto, recordatorioHasta } from '@/src/lib/voluntariado-pago';

export type OpsroomFlow = 'SOLICITUDES' | 'VENTAS' | 'CONTACTOS' | 'VOLUNTARIADO' | 'APORTES';

export async function postToOpsroomFlow(
  flow: OpsroomFlow,
  payload: Record<string, unknown>,
  timeoutMs = 5000,
): Promise<boolean> {
  const vars = env as unknown as Record<string, string | undefined>;
  const url = vars[`OPSROOM_${flow}_URL`];
  const key = vars[`OPSROOM_${flow}_CLAVE`];
  if (!url || !key) {
    console.error(`[opsroom] Missing OPSROOM_${flow}_URL or OPSROOM_${flow}_CLAVE`);
    return false;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-flujo-clave': key },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) console.error(`[opsroom] ${flow}: HTTP ${res.status}`);
    return res.ok;
  } catch (e) {
    console.error(`[opsroom] ${flow}:`, e instanceof Error ? e.name : 'error');
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

const cop = (n: number) => '$' + n.toLocaleString('es-CO') + ' COP';

/**
 * Qué pasó con el correo automático a la persona (acuse o confirmación). El sitio lo manda
 * por Resend, fuera del Correo de Opsroom: si no va en la nota del lead, el CRM no lo sabe.
 */
export type Acuse = { enviado: true; asunto: string } | { enviado: false };

/** Espera el envío y lo reduce a un Acuse. Nunca lanza. */
export function acuseDe(envio: Promise<string>): Promise<Acuse> {
  return envio.then((asunto): Acuse => ({ enviado: true, asunto }), (): Acuse => ({ enviado: false }));
}

const lineasAcuse = (a: Acuse | undefined, que: string) => !a ? [] : a.enviado
  ? ['', `Acuse automático enviado desde el sitio: «${a.asunto}». Es automático, no una respuesta del equipo.`]
  : ['', `No se pudo enviar el acuse automático: la persona no sabe que recibimos su ${que}.`];
/**
 * De dónde llegó la persona (lo arma public/analitica.js: «Instagram · entró por /pasadias · 2026-12-12»). Lo manda el
 * navegador: es un dato orientativo, no una verificación. Se deja en una línea y con tope, sin caracteres de control.
 */
export function origenSano(v: unknown): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
}
const lineaOrigen = (o: string | null | undefined) => (o ? [`Llegó desde: ${o}`] : []);

const tareaSinAcuse = (a: Acuse | undefined) => a && !a.enviado ? ' No le llegó el acuse automático: escríbele tú.' : '';
/**
 * El acuse cuenta como primer contacto (decisión del 15 dic): el flujo crea el lead en CONTACTADO si salió y en
 * NUEVO si no, para que el aviso de «sin primer contacto» salte solo cuando nadie le ha escrito. Sin acuse no se manda.
 */
const etapaPorAcuse = (a: Acuse | undefined) => a ? { etapa: a.enviado ? 'CONTACTADO' : 'NUEVO' } : {};

export interface SaleForOpsroom {
  bold_order_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  content_title: string;
  content_type: 'event' | 'pasadia';
  event_date: string;
  quantity: number;
  amount: number;
  ticket_details: unknown;
  origen?: string | null;
}

/** Venta aprobada: tarea para preparar la reserva y datos del comprador para el CRM. */
export function buildSaleTask(o: SaleForOpsroom, confirmacion?: Acuse) {
  const tipo = o.content_type === 'event' ? 'Evento' : 'Pasadía';
  const tickets = Array.isArray(o.ticket_details) ? o.ticket_details as { label?: string; quantity?: number; amount?: number }[] : [];
  const lines = [
    `Venta aprobada por Bold (webhook autenticado).`,
    '',
    `${tipo}: ${o.content_title}`,
    `Fecha: ${o.event_date}`,
    `Cupos: ${o.quantity}`,
    ...tickets.map((t) => `- ${t.label ?? 'Entrada'} × ${t.quantity ?? 1}${typeof t.amount === 'number' ? ` (${cop(t.amount)} c/u)` : ''}`),
    `Total: ${cop(o.amount)}`,
    '',
    `Cliente: ${o.customer_name}`,
    `Correo: ${o.customer_email}`,
    o.customer_phone ? `Teléfono: ${o.customer_phone}` : '',
    ...lineaOrigen(o.origen),
    '',
    `Orden: ${o.bold_order_id}`,
    !confirmacion ? 'El cliente ya recibió el correo de confirmación (si falló, hay aviso en Telegram).'
      : confirmacion.enviado ? `Confirmación enviada desde el sitio: «${confirmacion.asunto}».`
        : 'No se pudo enviar el correo de confirmación (hay aviso en Telegram): el cliente no la tiene.',
  ];
  const cuerpo = lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n').slice(0, 8000);
  return {
    tipo: 'venta',
    titulo: `Venta Bold · ${o.content_title} · ${o.event_date} · ${o.quantity} cupo${o.quantity === 1 ? '' : 's'}`.slice(0, 300),
    cuerpo,
    nota: cuerpo,
    tarea: `Preparar la reserva de ${o.customer_name}. Lo que compró (fecha, cupos, total y orden de Bold) está en su ficha del CRM.${confirmacion && !confirmacion.enviado ? ' No le llegó la confirmación: escríbele tú.' : ''}`.slice(0, 8000),
    nombre: o.customer_name.slice(0, 120),
    correo: o.customer_email.slice(0, 160),
    telefono: (o.customer_phone ?? '').slice(0, 40),
  };
}

/**
 * Aporte voluntario aprobado (flujo «Aportes del sitio»): la persona entra al CRM con el aporte como nota firmada por
 * ella. No lleva tarea, porque nadie tiene que hacer nada, salvo en dos casos: el aporte es alto (`alto`: agradecer en
 * persona) o el agradecimiento automático no salió. `resumen` ya viene armado («3 tés ($12.000 COP)»).
 */
export function buildAporteNote(a: {
  bold_order_id: string; nombre: string; email: string; resumen: string; locale: string; origen?: string | null; alto?: boolean;
}, agradecimiento?: Acuse) {
  const lines = [
    'Aporte voluntario aprobado por Bold (webhook autenticado).',
    '',
    `Aporte: ${a.resumen}`,
    `Nombre: ${a.nombre}`,
    `Correo: ${a.email}`,
    ...lineaOrigen(a.origen),
    '',
    `Orden: ${a.bold_order_id}`,
    !agradecimiento ? ''
      : agradecimiento.enviado ? `Agradecimiento automático enviado desde el sitio: «${agradecimiento.asunto}».`
        : 'No se pudo enviar el agradecimiento automático: la persona no tiene constancia de su aporte.',
    'Es un aporte voluntario: no se le ofreció certificado de donación.',
  ];
  const cuerpo = lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n').slice(0, 8000);
  const sinGracias = agradecimiento && !agradecimiento.enviado;
  const idioma = a.locale === 'en' ? ' (en inglés)' : '';
  const tarea = a.alto
    ? `Agradecer en persona a ${a.nombre} en ${a.email}${idioma}: hizo un aporte de ${a.resumen}. El detalle está en su ficha del CRM.${sinGracias ? ' No le llegó el agradecimiento automático.' : ''}`
    : sinGracias ? `Agradecer a ${a.nombre} en ${a.email}${idioma}: hizo un aporte y no le llegó el agradecimiento automático. El detalle está en su ficha del CRM.` : '';
  return {
    tipo: 'aporte',
    titulo: `Aporte · ${a.nombre} · ${a.resumen}`.slice(0, 300),
    cuerpo,
    nota: cuerpo,
    ...(tarea ? { tarea: tarea.slice(0, 8000) } : {}),
    nombre: a.nombre.slice(0, 120),
    correo: a.email.slice(0, 160),
    telefono: '',
    idioma: a.locale === 'en' ? 'inglés' : 'español',
  };
}

/** Pago que el webhook no aplicó solo (monto distinto, aprobado tras rechazo o tras expirar…). */
export function buildReviewTask(boldOrderId: string, motivo: string, detalle: Record<string, unknown> = {}) {
  const extra = Object.entries(detalle).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}: ${v}`);
  return {
    tipo: 'revision',
    titulo: `Revisar pago Bold · ${motivo}`.slice(0, 300),
    cuerpo: [
      `El webhook de Bold no pudo aplicar este pago automáticamente.`,
      '',
      `Motivo: ${motivo}`,
      `Orden: ${boldOrderId}`,
      ...extra,
      '',
      'Qué hacer: buscar la transacción en el panel de Bold y la orden en D1. Si el cliente pagó y ya no hay cupo, contactarlo y decidir reubicación o devolución.',
    ].join('\n').slice(0, 8000),
  };
}

/**
 * Mensaje del formulario de contacto (flujo «Contactos del sitio»): la persona entra al CRM con su mensaje como nota y
 * Ananda le responde por correo desde contacto@varsana.com. El sitio ya no manda el acuse: va en `acuse_*` para que el
 * flujo lo mande solo si Ananda no pudo responder. `tarea` es lo que queda para Ernesto si hace falta.
 */
export function buildContactTask(c: {
  nombre: string; email: string; mensaje: string; locale: string; pagina?: string; origen?: string; acuse?: Acuse;
  /** Asunto de la respuesta de Ananda y el acuse de respaldo (textos-para-opsroom.ts). */
  correos?: { asuntoRespuesta: string; acuse: { asunto: string; texto: string } };
}) {
  const cuerpo = [
    `Mensaje del formulario de contacto del sitio (${c.locale === 'en' ? 'página en inglés' : 'página en español'}).`,
    '',
    `Nombre: ${c.nombre}`,
    `Correo: ${c.email}`,
    c.pagina ? `Desde: ${c.pagina}` : '',
    ...lineaOrigen(c.origen),
    '',
    c.mensaje,
    '',
    `Responder a ${c.email}${c.locale === 'en' ? ' (en inglés)' : ''}.`,
    ...lineasAcuse(c.acuse, 'mensaje'),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').slice(0, 8000);
  return {
    tipo: 'contacto',
    titulo: `Contacto web · ${c.nombre}`.slice(0, 300),
    cuerpo,
    nota: cuerpo,
    tarea: `Responder a ${c.nombre} en ${c.email}${c.locale === 'en' ? ' (en inglés)' : ''}. Su mensaje está en su ficha del CRM.${tareaSinAcuse(c.acuse)}`.slice(0, 8000),
    nombre: c.nombre.slice(0, 120),
    correo: c.email.slice(0, 160),
    telefono: '',
    // para Ananda y el correo que sale desde contacto@ (respuesta o, si ella no pudo, el acuse)
    mensaje: c.mensaje.slice(0, 4000),
    idioma: c.locale === 'en' ? 'inglés' : 'español',
    ...(c.correos ? { asunto_respuesta: c.correos.asuntoRespuesta, acuse_asunto: c.correos.acuse.asunto, acuse_texto: c.correos.acuse.texto } : {}),
    ...etapaPorAcuse(c.acuse),
  };
}

/**
 * Aporte del voluntariado pagado (flujo «Ventas del sitio (Bold)»: quien paga pasa a Cliente). La nota deja en su
 * ficha que el cupo quedó asegurado; la tarea es preparar su llegada.
 */
export function buildVolunteerPaymentTask(p: {
  bold_order_id: string; id: number; nombre: string; email: string; telefono?: string | null;
  llegada: string; salida: string; noches: number; amount: number; locale: string;
}, constancia?: Acuse) {
  const estancia = `${formatStay(p.llegada, p.salida)} (${p.noches} noche${p.noches === 1 ? '' : 's'})`;
  const cuerpo = [
    'Aporte de manutención del voluntariado aprobado por Bold (webhook autenticado). Su cupo quedó asegurado.',
    '',
    `Estancia: ${estancia}`,
    `Llegada ${p.llegada} · salida ${p.salida}`,
    `Aporte pagado: ${cop(p.amount)} (100 %)`,
    '',
    `Voluntario: ${p.nombre}`,
    `Correo: ${p.email}`,
    p.telefono ? `WhatsApp: ${p.telefono}` : '',
    '',
    `Orden: ${p.bold_order_id}`,
    `Postulación #${p.id} en D1 (volunteer_applications).`,
    !constancia ? ''
      : constancia.enviado ? `Constancia enviada desde el sitio: «${constancia.asunto}».`
        : 'No se pudo enviar la constancia del pago: la persona no la tiene.',
  ];
  return {
    tipo: 'venta',
    titulo: `Voluntariado pagado · ${p.nombre} · ${estancia}`.slice(0, 300),
    cuerpo: cuerpo.filter((l, i) => l !== '' || cuerpo[i - 1] !== '').join('\n').slice(0, 8000),
    nota: cuerpo.filter((l, i) => l !== '' || cuerpo[i - 1] !== '').join('\n').slice(0, 8000),
    tarea: `Preparar la llegada de ${p.nombre} al voluntariado: ${estancia}. Ya pagó su aporte completo y su cupo está asegurado. El detalle está en su ficha del CRM.${constancia && !constancia.enviado ? ' No le llegó la constancia del pago: escríbele tú.' : ''}${p.locale === 'en' ? ' Escríbele en inglés.' : ''}`.slice(0, 8000),
    nombre: p.nombre.slice(0, 120),
    correo: p.email.slice(0, 160),
    telefono: (p.telefono ?? '').slice(0, 40),
  };
}

/**
 * Cuándo sale la aceptación del voluntariado: 12 horas después de postularse, pero de día en
 * Colombia (8:00 a. m. a 7:00 p. m., UTC−5 todo el año). Si a las 12 horas es de noche, sale a las
 * 8:00 a. m. siguientes. El flujo espera hasta esta hora (`aceptacion_hasta`, ISO en UTC).
 * Quien llega en menos de 48 horas no espera las 12 (31-dic): la aceptación trae el enlace de pago
 * y el cupo se asegura pagando antes de llegar, así que sale de una vez, también de día.
 */
export function aceptacionHasta(ahora: Date, llegada?: string): string {
  const BOGOTA = -5 * 3600_000, HORA = 3600_000;
  const t = ahora.getTime() + (llegada && llegaPronto(llegada, ahora) ? 0 : 12 * HORA);
  const local = new Date(t + BOGOTA);
  const h = local.getUTCHours() + local.getUTCMinutes() / 60;
  if (h >= 8 && h < 19) return new Date(t).toISOString();
  const ocho = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 8) - BOGOTA;
  return new Date(h < 8 ? ocho : ocho + 24 * HORA).toISOString();
}

/**
 * Postulación al voluntariado: tarea con la postulación completa y, si el correo no
 * existe, lead NUEVO (WEB) con cargo «Postulante a voluntariado» y el país como ciudad
 * (flujo «Voluntariado del sitio»).
 */
export function buildVolunteerTask(a: VolunteerApplication, meta: {
  locale: string; id?: number | null; llegaHoy?: boolean; origen?: string; acuse?: Acuse;
  aceptacion?: { asunto: string; texto: string }; ahora?: Date;
  /** El enlace de pago de la postulación y dónde consulta el flujo si ya pagó. Falta si no quedó en D1. */
  pago?: { url: string; estadoUrl: string };
  /** El recordatorio de pago que el flujo manda tres días antes de llegar, solo si no ha pagado. */
  recordatorio?: { asunto: string; texto: string };
}) {
  const ahora = meta.ahora ?? new Date();
  const hasta = meta.aceptacion ? aceptacionHasta(ahora, a.llegada) : '';
  const recordar = meta.pago && meta.recordatorio && hasta ? recordatorioHasta(a.llegada, hasta) : null;
  // Sin enlace de pago la aceptación sale igual, pero alguien tiene que cobrar: eso fuerza la tarea.
  const sinEnlace = !!meta.aceptacion && !meta.pago;
  const lineasPago = meta.pago
    ? [`Enlace de pago del aporte: ${meta.pago.url}`, 'El cupo se asegura con el pago del 100 % antes de llegar. El aporte es por persona.']
    : sinEnlace ? ['No se pudo generar el enlace de pago: el aporte hay que cobrarlo a mano.'] : [];
  const bloque = (titulo: string, lineas: string[]) => {
    const l = lineas.filter(Boolean);
    return l.length ? ['', `## ${titulo}`, ...l] : [];
  };
  const canal = a.canal === 'otro' && a.canalOtro ? `Otro: ${a.canalOtro}` : CANALES[a.canal];
  const partes = (salud: string[]) => [
    ...(meta.llegaHoy ? ['URGENTE: la persona quiere llegar HOY. Responder cuanto antes por WhatsApp.', ''] : []),
    `Postulación al programa de voluntariado desde el sitio (${meta.locale === 'en' ? 'página en inglés: responder en inglés' : 'página en español'}).`,
    ...bloque('Fechas', [
      `Estancia: ${formatStay(a.llegada, a.salida)} · ${a.noches} noche${a.noches === 1 ? '' : 's'} · ${FLEXIBILIDAD[a.flexibilidad]}`,
      `Llegada ${a.llegada} · salida ${a.salida}`,
      companyLine(a),
      `Aporte: ${copCOP(a.aporteEstimado)}`,
      ...lineasPago,
    ]),
    ...bloque('Persona', [
      `Nombre: ${a.nombre}`,
      `Edad: ${a.edad} · País: ${a.pais}`,
      `Correo: ${a.email}`,
      `WhatsApp: ${a.telefono}`,
      `Idiomas: ${languagesLine(a)}`,
    ]),
    ...bloque('Capacidades', [
      ...areaLines(a).map((l) => `- ${l}`),
      a.otrasHabilidades ? `Otras habilidades: ${a.otrasHabilidades}` : '',
      a.experiencia === 'si' ? `Experiencia previa en ecoaldeas o voluntariados: sí${a.experienciaDetalle ? ` — ${a.experienciaDetalle}` : ''}` : 'Sin experiencia previa en ecoaldeas o voluntariados.',
    ]),
    ...bloque('Motivación', [a.motivacion, a.aprender ? `\nQuiere aprender o llevarse: ${a.aprender}` : '']),
    ...bloque('Acuerdos de convivencia', [`Aceptó: ${a.acuerdos.map((k) => ACUERDOS[k]).join(' · ')}`]),
    ...salud,
    ...bloque('Redes y origen', [
      a.instagram ? `Instagram: ${a.instagram}` : '',
      a.enlace ? `Enlace: ${a.enlace}` : '',
      `Nos conoció por: ${canal}`,
      ...lineaOrigen(meta.origen),
    ]),
    '',
    meta.id ? `Postulación #${meta.id} en D1 (volunteer_applications).` : 'No quedó en D1: esta tarea es la copia de la postulación.',
    ...lineasAcuse(meta.acuse, 'postulación'),
  ].join('\n').slice(0, 8000);
  const cuerpo = partes(bloque('Salud y alimentación (confidencial)', [a.salud || 'Nada que informar.']));
  // La nota va al lead, que ve más gente que la tarea: la salud se queda solo en la tarea.
  const nota = partes(a.salud ? ['', 'Indicó información de salud o alimentación: está en la tarea de la postulación (confidencial).'] : []);
  // La tarea es solo la acción: la postulación vive en la ficha del lead. Lo único que va aquí es la salud y la
  // alimentación, que no deben quedar en el lead.
  const tarea = [
    ...(meta.llegaHoy ? ['URGENTE: la persona quiere llegar HOY. Responder cuanto antes por WhatsApp.', ''] : []),
    `Revisar la postulación de ${a.nombre} y responderle por WhatsApp (${a.telefono}) o correo (${a.email})${meta.locale === 'en' ? ', en inglés' : ''}. La postulación completa está en su ficha del CRM.${tareaSinAcuse(meta.acuse)}`,
    ...(sinEnlace ? ['', `No se pudo generar su enlace de pago: cóbrale tú el aporte (${copCOP(a.aporteEstimado)}). El cupo se asegura con el pago del 100 % antes de llegar.`] : []),
    ...(a.salud ? ['', '## Salud y alimentación (confidencial)', a.salud] : []),
  ].join('\n').slice(0, 8000);
  return {
    tipo: 'voluntariado',
    titulo: `${meta.llegaHoy ? 'URGENTE · llega hoy · ' : ''}Voluntariado · ${a.nombre} · ${formatStay(a.llegada, a.salida)} (${a.noches} noche${a.noches === 1 ? '' : 's'})`.slice(0, 300),
    cuerpo,
    nota,
    tarea,
    nombre: a.nombre.slice(0, 120),
    correo: a.email.slice(0, 160),
    telefono: a.telefono.slice(0, 40),
    pais: a.pais.slice(0, 80),
    // la plantilla «Formulario del sitio» de Opsroom crea la tarea si es urgente, aunque el acuse haya salido
    ...(meta.llegaHoy ? { urgente: 'llega hoy' } : sinEnlace ? { urgente: 'sin enlace de pago' } : {}),
    // la aceptación que el flujo manda a las 12 horas (de día: aceptacion_hasta; de una vez si llega en menos de 48 horas),
    // salvo que «salud» diga algo de salud mental (lo revisa Ernesto)
    salud: (a.salud ?? '').slice(0, 2000),
    ...(meta.aceptacion ? { aceptacion_asunto: meta.aceptacion.asunto, aceptacion_texto: meta.aceptacion.texto, aceptacion_hasta: hasta } : {}),
    // el enlace de pago (también para la tarea de Ernesto cuando acepta a mano) y, si hay tiempo, el recordatorio:
    // el flujo espera hasta `recordatorio_hasta`, consulta `pago_estado_url` y solo lo manda si sigue `pending`
    ...(meta.pago ? { pago_url: meta.pago.url, pago_estado_url: meta.pago.estadoUrl } : {}),
    ...(recordar && meta.recordatorio ? { recordatorio_hasta: recordar, recordatorio_asunto: meta.recordatorio.asunto, recordatorio_texto: meta.recordatorio.texto } : {}),
    ...etapaPorAcuse(meta.acuse),
  };
}
