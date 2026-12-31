/**
 * Lo que hace el webhook de Bold con el pago del aporte de un voluntario (`voluntariado-<UUID>`).
 * Lo llama `src/pages/api/webhook/bold.ts` después de autenticar la firma: aquí no se verifica
 * nada de Bold, solo se aplica el pago ya autenticado.
 *
 * Como en los aportes de /donar, no hay cupos contados que devolver: un aprobado que llega después
 * de un rechazo del mismo intento se acepta. Lo propio de aquí es que una postulación solo se paga
 * una vez: si llega un segundo intento aprobado, el dinero entró dos veces y lo revisa el equipo.
 * Nada de esto crea tareas en Opsroom: los avisos al equipo van por Telegram.
 */
import { boldJSON, type BoldSale } from '@/src/lib/bold';
import { sendAcknowledgementEmail } from '@/src/lib/email';
import { escapeHTML, sendTelegramMessage, buildPaymentReviewMessage } from '@/src/lib/telegram';
import { postToOpsroomFlow, buildVolunteerPaymentNote, acuseDe } from '@/src/lib/opsroom';
import { enviarEventoServidor } from '@/src/lib/medicion';
import { copCOP, formatStay } from '@/src/lib/volunteer';

interface Intento {
  id: number;
  status: string;
  amount: number;
  currency: string;
  sesion_umami: string | null;
  application_id: number;
  nombre: string;
  email: string;
  telefono: string | null;
  llegada: string;
  salida: string;
  noches: number;
  locale: string | null;
  pago_estado: string | null;
}

const skipped = (reason: string) => boldJSON({ ok: true, skipped: true, reason });

/** Solo quien ganó el paso a `paid` avisa: un duplicado de Bold no confirma dos veces. */
async function avisarPago(ref: string, i: Intento): Promise<void> {
  const locale = i.locale === 'en' ? 'en' : 'es';
  // La constancia sale primero para que Telegram y la ficha digan si llegó.
  const constancia = await acuseDe(sendAcknowledgementEmail(
    i.email, { kind: 'voluntariadoPago', locale, nombre: i.nombre, llegada: i.llegada, salida: i.salida, noches: i.noches, monto: i.amount }, i.application_id,
  ));
  // El aviso al equipo es este: no se crea ninguna tarea (Jaime, 31-dic).
  try {
    await sendTelegramMessage(
      `✅ <b>Voluntariado pagado: cupo asegurado</b>\n` +
      `<b>${escapeHTML(i.nombre)}</b> (${escapeHTML(i.email)})${locale === 'en' ? ' · EN' : ''}\n` +
      `📅 ${escapeHTML(formatStay(i.llegada, i.salida))} · ${i.noches} noche${i.noches === 1 ? '' : 's'}\n` +
      `💰 ${escapeHTML(copCOP(i.amount))}\n` +
      `<b>Orden:</b> <code>${escapeHTML(ref)}</code>` +
      (constancia.enviado ? '' : '\n⚠️ No le llegó la constancia del pago: hay que escribirle.'),
    );
  } catch {
    console.error('[voluntariado-pago] Telegram notification failed');
  }
  // Opsroom Varsana: la persona pasa a Cliente y el pago queda como nota en su ficha. Sin tarea. Nunca lanza.
  await postToOpsroomFlow('VOLUNTARIADO', buildVolunteerPaymentNote({
    bold_order_id: ref, id: i.application_id, nombre: i.nombre, email: i.email, telefono: i.telefono,
    llegada: i.llegada, salida: i.salida, noches: i.noches, amount: i.amount,
  }, constancia));
  // Umami: el pago cuenta aunque la persona no vuelva al sitio. Nunca lanza.
  await enviarEventoServidor({
    nombre: 'voluntariado-pagado', url: '/pago/voluntariado/resultado', sesion: i.sesion_umami,
    datos: { monto: i.amount, noches: i.noches },
  });
}

/** Un aprobado que no se puede aplicar tal cual: avisa una sola vez por intento, por Telegram (sin tarea). */
async function revisar(db: D1Database, ref: string, motivo: string, detalle: Record<string, unknown>): Promise<void> {
  try {
    const r = await db.prepare(
      `UPDATE volunteer_payments SET bold_tx_status = 'review', updated_at = datetime('now')
       WHERE bold_order_id = ? AND COALESCE(bold_tx_status, '') <> 'review'`,
    ).bind(ref).run();
    if (r.meta.changes !== 1) return;
  } catch {
    console.error('[voluntariado-pago] Review flag failed');
    return;
  }
  const lineas = Object.entries(detalle).map(([k, v]) => `<b>${escapeHTML(k)}:</b> ${escapeHTML(String(v))}`).join('\n');
  try {
    await sendTelegramMessage(`${buildPaymentReviewMessage(ref, motivo)}\n${lineas}`);
  } catch {
    console.error('[voluntariado-pago] Review notification failed');
  }
}

export async function procesarPagoDeVoluntariado(db: D1Database, payload: BoldSale): Promise<Response> {
  const ref = payload.data.metadata.reference;
  const { total, currency } = payload.data.amount;
  const i = await db.prepare(
    `SELECT p.id, p.status, p.amount, p.currency, p.sesion_umami, p.application_id,
            a.nombre, a.email, a.telefono, a.llegada, a.salida, a.noches, a.locale, a.pago_estado
     FROM volunteer_payments p JOIN volunteer_applications a ON a.id = p.application_id
     WHERE p.bold_order_id = ?`,
  ).bind(ref).first<Intento>();
  if (!i) return skipped('order_not_found');
  const detalle = { Evento: payload.type, Voluntario: `${i.nombre} <${i.email}>`, Estancia: `${i.llegada} → ${i.salida}` };

  if (!Number.isFinite(i.amount) || i.amount !== total || i.currency !== currency) {
    if (payload.type === 'SALE_APPROVED') {
      await revisar(db, ref, 'aporte del voluntariado con monto o moneda distintos a lo guardado', {
        ...detalle, 'En el sitio': `${i.amount} ${i.currency}`, 'En Bold': `${total} ${currency}`,
      });
    }
    return boldJSON({ error: 'Payment amount or currency mismatch' }, 409);
  }
  if (i.status === 'paid') return skipped('already_paid');

  if (payload.type === 'SALE_APPROVED') {
    const r = await db.prepare(
      `UPDATE volunteer_payments SET status = 'paid', bold_tx_status = 'approved', updated_at = datetime('now')
       WHERE bold_order_id = ? AND status IN ('pending', 'failed') AND amount = ? AND currency = ?`,
    ).bind(ref, total, currency).run();
    if (r.meta.changes !== 1) return skipped('already_paid'); // otra entrega autenticada ganó
    // La postulación se paga una sola vez: gana el primer intento aprobado.
    const a = await db.prepare(
      `UPDATE volunteer_applications SET pago_estado = 'paid', pagado_en = ? WHERE id = ? AND pago_estado IS NULL`,
    ).bind(new Date().toISOString(), i.application_id).run();
    if (a.meta.changes !== 1) {
      await revisar(db, ref, 'pago aprobado de una postulación de voluntariado que ya estaba pagada o que la persona reemplazó por otra más reciente: revisar si hay que devolverlo', {
        ...detalle, Monto: `${total} ${currency}`,
      });
      return boldJSON({ ok: true, review: true });
    }
    await avisarPago(ref, i);
    return boldJSON({ ok: true });
  }

  // SALE_REJECTED: solo se anota; la persona puede volver a intentarlo con su enlace.
  if (i.status === 'failed') return skipped('already_failed');
  await db.prepare(
    `UPDATE volunteer_payments SET status = 'failed', bold_tx_status = 'declined', updated_at = datetime('now')
     WHERE bold_order_id = ? AND status = 'pending'`,
  ).bind(ref).run();
  return boldJSON({ ok: true });
}
