/**
 * Confirmaciones y acuses transaccionales con bindings runtime y clave de idempotencia
 * estable por orden. Los fallos se propagan sin datos del proveedor/secretos.
 */
import { env } from 'cloudflare:workers';
import { Resend } from 'resend';
import { render } from 'react-email';
import OrderConfirmationEmail from '@/src/emails/OrderConfirmationEmail';
import AcknowledgementEmail, {
  acknowledgementCopy, type AcknowledgementEmailProps,
} from '@/src/emails/AcknowledgementEmail';

interface TicketDetail {
  label: string;
  amount: number;
  quantity: number;
}

interface OrderEmailData {
  bold_order_id: string;
  customer_email: string;
  customer_name: string;
  content_title: string;
  content_type: 'event' | 'pasadia';
  event_date: string;
  ticket_details: unknown;
  amount: number;
  currency: string;
}

const EMAIL_TIMEOUT_MS = 10_000;
const EMAIL_FAILURE = 'Order confirmation email unavailable';
const ACK_FAILURE = 'Acknowledgement email unavailable';
/** Las respuestas a cualquier correo del sitio llegan al buzón contacto@ de Opsroom (reservas@ no tiene buzón). */
export const REPLY_TO = 'contacto@varsana.com';

/**
 * El remitente como lo ve la persona en su buzón: siempre «Varsana», nunca la parte local de la
 * dirección («reservas»). `RESEND_FROM_EMAIL` puede traer solo la dirección o ya un nombre; el nombre
 * que manda es este. Jaime, 31-dic-2026: «debería ser Varsana, como hacen todos».
 */
export const NOMBRE_DEL_REMITENTE = 'Varsana';
export function remitente(configurado: string): string {
  const direccion = (configurado.match(/<([^<>]+)>/)?.[1] ?? configurado).trim();
  return `${NOMBRE_DEL_REMITENTE} <${direccion}>`;
}

// Resend's send options do not expose AbortSignal. Its public fetchRequest
// method is the transport hook: keep cancellation local to this client/request.
class RequestBoundResend extends Resend {
  constructor(apiKey: string, private readonly signal: AbortSignal) {
    super(apiKey);
  }

  override fetchRequest<T>(path: string, options: RequestInit = {}) {
    return super.fetchRequest<T>(path, { ...options, signal: this.signal });
  }
}

function normalizeTickets(raw: unknown): TicketDetail[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((ticket: unknown) => {
    const t = ticket && typeof ticket === 'object' ? ticket as Record<string, unknown> : {};
    return {
      label: typeof t.label === 'string' ? t.label : 'Ticket',
      amount: typeof t.amount === 'number' ? t.amount : 0,
      quantity: typeof t.quantity === 'number' ? t.quantity : 1,
    };
  });
}

interface Delivery {
  to: string;
  subject: string;
  html: () => Promise<string>;
  replyTo?: string;
  idempotencyKey?: string;
}

/**
 * Envía por Resend con la clave y el remitente leídos en cada llamada y un plazo
 * de EMAIL_TIMEOUT_MS. Cualquier fallo se reduce a `failure`, sin datos del proveedor.
 */
async function deliver(mail: Delivery, failure: string, label: string): Promise<void> {
  // Read per call: isolates may survive a binding/secret rotation.
  const apiKey = env.RESEND_API_KEY;
  const from = env.RESEND_FROM_EMAIL;
  if (typeof apiKey !== 'string' || !apiKey.trim() || typeof from !== 'string' || !from.trim()) {
    console.error('[email] Configuration unavailable');
    throw new Error(failure);
  }

  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        reject(new Error(failure));
      }, EMAIL_TIMEOUT_MS);
    });
    await Promise.race([
      deadline,
      (async () => {
        const resend = new RequestBoundResend(apiKey, controller.signal);
        const html = await mail.html();
        // A slow renderer must not initiate delivery after our deadline.
        if (controller.signal.aborted) throw new Error(failure);
        const { data, error } = await resend.emails.send({
          from: remitente(from),
          to: [mail.to],
          subject: mail.subject,
          html,
          ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
        }, mail.idempotencyKey ? { idempotencyKey: mail.idempotencyKey } : undefined);
        if (error || !data?.id) throw new Error(failure);
      })(),
    ]);
    console.log(`[email] ${label} sent`);
  } catch {
    // Provider errors may contain credentials or customer data. Never forward
    // their body/message/cause to logs, callers, or the Telegram error alert.
    console.error(`[email] ${label} failed`);
    throw new Error(failure);
  } finally {
    clearTimeout(timeout);
  }
}

/** Devuelve el asunto que salió, para anotarlo en la ficha del comprador en Opsroom. */
export async function sendOrderConfirmationEmail(order: OrderEmailData): Promise<string> {
  let tickets = normalizeTickets(order.ticket_details);
  if (tickets.length === 0) {
    tickets = [{ label: 'Reserva', amount: order.amount, quantity: 1 }];
  }
  const prefix = order.content_type === 'event'
    ? 'Confirmación de tu reserva'
    : 'Confirmación de tu pasadía';
  const subject = `${prefix}: ${order.content_title}`;
  await deliver({
    to: order.customer_email,
    subject,
    html: () => render(OrderConfirmationEmail({
      customerName: order.customer_name,
      contentTitle: order.content_title,
      contentType: order.content_type,
      eventDate: order.event_date,
      tickets,
      totalAmount: order.amount,
      currency: order.currency,
      orderId: order.bold_order_id,
    })),
    replyTo: REPLY_TO,
    idempotencyKey: `order-confirmation/${order.bold_order_id}`,
  }, EMAIL_FAILURE, 'Confirmation');
  return subject;
}

/**
 * Acuse inmediato a quien escribió por /contacto o se postuló al voluntariado.
 * `id` es la fila de D1: si existe, un reintento no manda el acuse dos veces.
 * Devuelve el asunto que salió, para anotarlo en la ficha del lead en Opsroom.
 */
export async function sendAcknowledgementEmail(
  to: string, props: AcknowledgementEmailProps, id: number | null,
): Promise<string> {
  const subject = acknowledgementCopy(props).subject;
  await deliver({
    to,
    subject,
    html: () => render(AcknowledgementEmail(props)),
    replyTo: REPLY_TO,
    idempotencyKey: id ? `acuse/${props.kind}/${id}` : undefined,
  }, ACK_FAILURE, 'Acknowledgement');
  return subject;
}
