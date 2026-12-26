/**
 * Lo que hace el webhook de Bold con un aporte voluntario (`aporte-<UUID>`).
 * Lo llama `src/pages/api/webhook/bold.ts` después de autenticar la firma: aquí
 * no se verifica nada de Bold, solo se aplica el pago ya autenticado.
 *
 * Diferencias con una reserva: no hay cupos que devolver ni que hayan podido
 * venderse a otro. Por eso un aprobado que llega después de un rechazo (la
 * persona reintentó en la misma ventana de Bold) se acepta sin revisión manual.
 */
import { boldJSON, type BoldSale } from '@/src/lib/bold';
import { APORTE_ALTO, resumenAporte, tesDe } from '@/src/lib/aportes';
import { sendAcknowledgementEmail } from '@/src/lib/email';
import { sendTelegramMessage, buildAporteMessage, buildPaymentReviewMessage } from '@/src/lib/telegram';
import { postToOpsroomFlow, buildAporteNote, buildReviewTask, acuseDe } from '@/src/lib/opsroom';
import { enviarEventoServidor } from '@/src/lib/medicion';

interface DonationRow {
  id: number;
  status: string;
  amount: number;
  currency: string;
  donor_name: string;
  donor_email: string;
  locale: string | null;
  origen: string | null;
  sesion_umami: string | null;
}

const skipped = (reason: string) => boldJSON({ ok: true, skipped: true, reason });

/** Solo quien ganó el paso a `paid` avisa: un duplicado de Bold no agradece dos veces. */
async function avisarAporte(ref: string, d: DonationRow): Promise<void> {
  const resumen = resumenAporte(d.amount);
  const locale = d.locale === 'en' ? 'en' : 'es';
  try {
    await sendTelegramMessage(buildAporteMessage({ nombre: d.donor_name, email: d.donor_email, resumen, bold_order_id: ref }));
  } catch {
    console.error('[aporte] Telegram notification failed');
  }
  const agradecimiento = await acuseDe(sendAcknowledgementEmail(
    d.donor_email, { kind: 'aporte', locale, nombre: d.donor_name, monto: d.amount, tes: tesDe(d.amount) }, d.id,
  ));
  // Opsroom Varsana: la persona y su aporte en el CRM. Nunca lanza.
  await postToOpsroomFlow('APORTES', buildAporteNote({
    bold_order_id: ref, nombre: d.donor_name, email: d.donor_email, resumen, locale,
    origen: d.origen, alto: d.amount >= APORTE_ALTO,
  }, agradecimiento));
  // Umami: el aporte cuenta aunque la persona no vuelva al sitio. Nunca lanza.
  await enviarEventoServidor({
    nombre: 'aporte-recibido', url: '/donar/gracias', sesion: d.sesion_umami,
    datos: { monto: d.amount, tes: tesDe(d.amount) ?? 0 },
  });
}

/** Un aprobado que no coincide con lo guardado: avisa una sola vez (Bold reintenta mientras respondamos 409). */
async function revisar(db: D1Database, ref: string, motivo: string, detalle: Record<string, unknown>): Promise<void> {
  try {
    const r = await db.prepare(
      `UPDATE donations SET bold_tx_status = 'review', updated_at = datetime('now')
       WHERE bold_order_id = ? AND COALESCE(bold_tx_status, '') <> 'review'`,
    ).bind(ref).run();
    if (r.meta.changes !== 1) return;
  } catch {
    console.error('[aporte] Review flag failed');
    return;
  }
  await Promise.allSettled([
    sendTelegramMessage(buildPaymentReviewMessage(ref, motivo)),
    postToOpsroomFlow('VENTAS', buildReviewTask(ref, motivo, detalle)),
  ]);
}

export async function procesarAporte(db: D1Database, payload: BoldSale): Promise<Response> {
  const ref = payload.data.metadata.reference;
  const { total, currency } = payload.data.amount;
  const d = await db.prepare(
    `SELECT id, status, amount, currency, donor_name, donor_email, locale, origen, sesion_umami
     FROM donations WHERE bold_order_id = ?`,
  ).bind(ref).first<DonationRow>();
  if (!d) return skipped('order_not_found');

  if (!Number.isFinite(d.amount) || d.amount !== total || d.currency !== currency) {
    if (payload.type === 'SALE_APPROVED') {
      await revisar(db, ref, 'aporte con monto o moneda distintos a lo guardado', {
        Evento: payload.type, Persona: `${d.donor_name} <${d.donor_email}>`,
        'En el sitio': `${d.amount} ${d.currency}`, 'En Bold': `${total} ${currency}`,
      });
    }
    return boldJSON({ error: 'Payment amount or currency mismatch' }, 409);
  }
  if (d.status === 'paid') return skipped('already_paid');

  if (payload.type === 'SALE_APPROVED') {
    const r = await db.prepare(
      `UPDATE donations SET status = 'paid', bold_tx_status = 'approved', updated_at = datetime('now')
       WHERE bold_order_id = ? AND status IN ('pending', 'failed') AND amount = ? AND currency = ?`,
    ).bind(ref, total, currency).run();
    if (r.meta.changes !== 1) return skipped('already_paid'); // otra entrega autenticada ganó
    await avisarAporte(ref, d);
    return boldJSON({ ok: true });
  }

  // SALE_REJECTED: solo se anota; no hay nada que devolver y un pago ya recibido no se degrada.
  if (d.status === 'failed') return skipped('already_failed');
  await db.prepare(
    `UPDATE donations SET status = 'failed', bold_tx_status = 'declined', updated_at = datetime('now')
     WHERE bold_order_id = ? AND status = 'pending'`,
  ).bind(ref).run();
  return boldJSON({ ok: true });
}
