import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getDB } from '@/src/lib/d1';
import { getEntry } from 'astro:content';
import { sendOrderConfirmationEmail } from '@/src/lib/email';
import { sendTelegramMessage, buildSaleMessage, buildEmailErrorMessage, buildPaymentReviewMessage } from '@/src/lib/telegram';
import { postToOpsroomFlow, buildSaleTask, buildReviewTask, type Acuse } from '@/src/lib/opsroom';
import { enviarEventoServidor } from '@/src/lib/medicion';
import { datosDeExperimentos } from '@/src/lib/experimentos';
import {
  boldJSON, getBoldWebhookSecret, isBoldSale, isNonEmptyString, isRecord, verifyBoldSignature,
} from '@/src/lib/bold';
import { esRefDeAporte } from '@/src/lib/aportes';
import { procesarAporte } from '@/src/lib/aporte-pago';
import { esRefDePagoVoluntariado } from '@/src/lib/voluntariado-pago';
import { procesarPagoDeVoluntariado } from '@/src/lib/voluntariado-pago-bold';

export const prerender = false;

interface OrderRow {
  status: string;
  content_type: string;
  content_id: string;
  quantity: number;
  event_date: string;
  customer_email: string;
  customer_name: string;
  customer_phone: string | null;
  ticket_details: string;
  origen: string | null;
  experimentos: string | null;
  sesion_umami: string | null;
  amount: number;
  currency: string;
}

/** Only the winner of the pending -> paid compare-and-set may deliver. */
async function notifyApproval(orderId: string, order: OrderRow): Promise<void> {
  let contentTitle = order.content_id.replace(/-/g, ' ');
  try {
    const collection = order.content_type === 'event' ? 'events' : 'pasadias';
    const entry = await getEntry(collection, order.content_id);
    if (entry?.data && typeof entry.data.title === 'string') contentTitle = entry.data.title;
  } catch {
    // Keep existing content-id fallback and the existing ES/EN confirmation template.
  }

  let ticketDetails: unknown = [];
  try { ticketDetails = JSON.parse(order.ticket_details); } catch { /* default tickets */ }
  const orderData = {
    bold_order_id: orderId,
    customer_email: order.customer_email,
    customer_name: order.customer_name || 'Invitado',
    customer_phone: order.customer_phone,
    content_title: contentTitle,
    content_type: order.content_type as 'event' | 'pasadia',
    event_date: order.event_date,
    ticket_details: ticketDetails,
    amount: order.amount,
    currency: order.currency,
  };

  try {
    await sendTelegramMessage(buildSaleMessage(orderData));
  } catch {
    // A Telegram outage must not suppress the customer confirmation.
    console.error('[bold-webhook] Sale notification failed');
  }
  let confirmacion: Acuse = { enviado: false };
  try {
    confirmacion = { enviado: true, asunto: await sendOrderConfirmationEmail(orderData) };
  } catch {
    console.error('[bold-webhook] Confirmation email failed');
    try {
      await sendTelegramMessage(buildEmailErrorMessage(orderId, 'Confirmation email delivery failed'));
    } catch {
      console.error('[bold-webhook] Email error notification failed');
    }
  }
  // Opsroom Varsana: tarea «Venta Bold» y comprador en el CRM. Nunca lanza.
  await postToOpsroomFlow('VENTAS', buildSaleTask({
    ...orderData, customer_phone: order.customer_phone, quantity: order.quantity, origen: order.origen,
  }, confirmacion));
  // Umami: la venta cuenta aunque la persona no vuelva al sitio, en su visita y con las variantes que vio. Nunca lanza.
  await enviarEventoServidor({
    nombre: 'pago-aprobado',
    url: '/pago/exito',
    sesion: order.sesion_umami,
    datos: { monto: order.amount, tipo: order.content_type, contenido: order.content_id, ...datosDeExperimentos(order.experimentos) },
  });
}

/**
 * Avisa UNA vez por orden que un pago necesita revisión manual (Telegram +
 * tarea en Opsroom). Bold reintenta mientras respondamos 409: la marca
 * `bold_tx_status = 'review'` en D1 evita repetir el aviso en cada reintento.
 * No cambia `status` ni toca inventario.
 */
async function flagForReview(
  db: D1Database, orderId: string, motivo: string, detalle: Record<string, unknown> = {},
): Promise<void> {
  try {
    const r = await db.prepare(
      `UPDATE orders SET bold_tx_status = 'review', updated_at = datetime('now')
       WHERE bold_order_id = ? AND COALESCE(bold_tx_status, '') <> 'review'`,
    ).bind(orderId).run();
    if (r.meta.changes !== 1) return;
  } catch {
    console.error('[bold-webhook] Review flag failed');
    return;
  }
  await Promise.allSettled([
    sendTelegramMessage(buildPaymentReviewMessage(orderId, motivo)),
    postToOpsroomFlow('VENTAS', buildReviewTask(orderId, motivo, detalle)),
  ]);
}

const manualReview = () => boldJSON({ error: 'Payment requires manual review', reason: 'manual_review' }, 409);
const skipped = (reason: string) => boldJSON({ ok: true, skipped: true, reason });

/** The authenticated webhook is the ONLY authority that mutates payment status. */
export const POST: APIRoute = async ({ request }) => {
  let secret: string;
  try {
    secret = getBoldWebhookSecret(env);
  } catch {
    console.error('[bold-webhook] Invalid server configuration');
    return boldJSON({ error: 'Server configuration error' }, 500);
  }

  const signature = request.headers.get('x-bold-signature') ?? '';
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) return boldJSON({ error: 'Invalid signature' }, 401);

  // Bound unauthenticated input before buffering. Bold events are small JSON bodies.
  const chunks: Uint8Array[] = [];
  let length = 0;
  let rawBody: string;
  try {
    const reader = request.body?.getReader();
    if (!reader) return boldJSON({ error: 'Missing body' }, 400);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 64 * 1024) {
        await reader.cancel();
        return boldJSON({ error: 'Payload too large' }, 413);
      }
      chunks.push(value);
    }
    rawBody = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Buffer.concat(chunks));
  } catch {
    return boldJSON({ error: 'Cannot read UTF-8 body' }, 400);
  }

  if (!verifyBoldSignature(rawBody, signature, secret)) {
    // Never log raw bodies, signature values, customer data, or key details.
    console.warn('[bold-webhook] Signature verification failed');
    return boldJSON({ error: 'Invalid signature' }, 401);
  }

  let payload: unknown;
  try { payload = JSON.parse(rawBody); } catch { return boldJSON({ error: 'Invalid JSON' }, 400); }
  if (!isRecord(payload) || !isNonEmptyString(payload.id) || !isNonEmptyString(payload.type)) {
    return boldJSON({ error: 'Invalid event' }, 400);
  }
  // Refunds/voids and future events are deliberately NOT payment mutations.
  if (payload.type !== 'SALE_APPROVED' && payload.type !== 'SALE_REJECTED') return skipped('unsupported_event');
  if (!isBoldSale(payload)) return boldJSON({ error: 'Invalid sale event' }, 400);

  const orderId = payload.data.metadata.reference; // subject is a Bold payment ID, NOT our order ID.
  const { total, currency } = payload.data.amount;
  try {
    const db = getDB(env);
    // Aportes voluntarios (/donar): otra tabla y sin cupos. Misma firma ya verificada arriba.
    if (esRefDeAporte(orderId)) return await procesarAporte(db, payload);
    // Aporte de manutención del voluntariado (/pago/voluntariado): tampoco tiene cupos contados.
    if (esRefDePagoVoluntariado(orderId)) return await procesarPagoDeVoluntariado(db, payload);
    const order = await db.prepare(
      `SELECT status, content_type, content_id, quantity, event_date,
              customer_email, customer_name, customer_phone, ticket_details, amount, currency, origen,
              experimentos, sesion_umami
       FROM orders WHERE bold_order_id = ?`,
    ).bind(orderId).first<OrderRow>();
    if (!order) return skipped('order_not_found');
    const detalle = { Evento: payload.type, Cliente: `${order.customer_name} <${order.customer_email}>`, Contenido: `${order.content_type}/${order.content_id} · ${order.event_date}` };
    if (!Number.isFinite(order.amount) || order.amount !== total || order.currency !== currency) {
      if (payload.type === 'SALE_APPROVED') {
        await flagForReview(db, orderId, 'monto o moneda distintos a la orden', { ...detalle, 'En la orden': `${order.amount} ${order.currency}`, 'En Bold': `${total} ${currency}` });
      }
      return boldJSON({ error: 'Payment amount or currency mismatch' }, 409);
    }
    if (order.status === 'paid') return skipped('already_paid');
    if (order.status === 'failed' || order.status === 'expired') {
      // Released stock cannot be resurrected by a late approval without reserving again.
      if (payload.type === 'SALE_REJECTED') return skipped(order.status === 'failed' ? 'already_failed' : 'already_expired');
      await flagForReview(db, orderId, order.status === 'failed' ? 'aprobado después de un rechazo' : 'aprobado después de expirar la reserva (cupos devueltos)', detalle);
      return manualReview();
    }
    if (order.status !== 'pending') {
      await flagForReview(db, orderId, `estado inesperado «${order.status}»`, detalle);
      return manualReview();
    }

    if (payload.type === 'SALE_APPROVED') {
      const result = await db.prepare(
        `UPDATE orders
         SET status = 'paid', bold_tx_status = 'approved', updated_at = datetime('now')
         WHERE bold_order_id = ? AND status = 'pending' AND amount = ? AND currency = ?`,
      ).bind(orderId, total, currency).run();
      if (result.meta.changes === 1) {
        // Await all delivery work; no floating promises or dependence on request lifetime.
        await notifyApproval(orderId, order);
        return boldJSON({ ok: true });
      }
    } else {
      if (!Number.isSafeInteger(order.quantity) || order.quantity <= 0 || !isNonEmptyString(order.event_date)) return manualReview();
      // D1 batch is transactional and sequential. The inventory UPDATE only runs
      // while the matching order is pending. changes() gates the status UPDATE
      // on exactly one inventory row being released in the preceding statement.
      // If stock is absent/inconsistent neither changes; if SQL fails both roll back.
      const results = await db.batch([
        db.prepare(
          `UPDATE inventory
           SET stock_reserved = stock_reserved - ?, updated_at = datetime('now')
           WHERE content_type = ? AND content_id = ? AND event_date = ? AND stock_reserved >= ?
             AND EXISTS (
               SELECT 1 FROM orders WHERE bold_order_id = ? AND status = 'pending'
                 AND amount = ? AND currency = ? AND quantity = ?
                 AND content_type = ? AND content_id = ? AND event_date = ?
             )`,
        ).bind(order.quantity, order.content_type, order.content_id, order.event_date, order.quantity,
          orderId, total, currency, order.quantity, order.content_type, order.content_id, order.event_date),
        db.prepare(
          `UPDATE orders
           SET status = 'failed', bold_tx_status = 'declined', updated_at = datetime('now')
           WHERE bold_order_id = ? AND status = 'pending' AND amount = ? AND currency = ?
             AND changes() = 1`,
        ).bind(orderId, total, currency),
      ]);
      if (results[1].meta.changes === 1) return boldJSON({ ok: true });
    }

    // Another authenticated delivery may have won after the initial read.
    const current = await db.prepare('SELECT status FROM orders WHERE bold_order_id = ?')
      .bind(orderId).first<{ status: string }>();
    if (current?.status === 'paid') return skipped('already_paid');
    if (current?.status === 'failed' && payload.type === 'SALE_REJECTED') return skipped('already_failed');
    if (current?.status === 'expired' && payload.type === 'SALE_REJECTED') return skipped('already_expired');
    if (payload.type === 'SALE_APPROVED') await flagForReview(db, orderId, `carrera con otra entrega (estado «${current?.status ?? 'desconocido'}»)`, detalle);
    return manualReview();
  } catch {
    console.error('[bold-webhook] Payment processing failed');
    return boldJSON({ error: 'Internal error' }, 500);
  }
};
