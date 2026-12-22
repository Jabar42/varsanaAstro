/// <reference types="@cloudflare/workers-types" />

/**
 * Capa de acceso a D1 para el control de inventario.
 * Las funciones reciben `DB` como argumento (D1Database binding)
 * porque lo inyecta el runtime de Workers (`cloudflare:workers` env).
 */

export interface PendingOrderReservation {
  orderId: string;
  contentType: string;
  contentId: string;
  eventDate: string;
  stockMax: number;
  quantity: number;
  amount: number;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  /** De dónde llegó la persona (migración 0004); va a la nota de la venta en Opsroom. */
  origen?: string | null;
  /** Experimentos que vio, «id~variante.…» (migración 0005); van con «pago-aprobado» a Umami. */
  experimentos?: string | null;
  /** Token de la sesión de Umami (x-umami-cache), para que el pago cuente en la visita de quien compró. */
  sesionUmami?: string | null;
  ticketDetails: string;
  /** Documento y ciudad de quien paga, y acompañantes como JSON (migración 0006). */
  customerDocumentType?: string | null;
  customerDocument?: string | null;
  customerCity?: string | null;
  attendees?: string | null;
  /** Constancia de la casilla de políticas: cuándo y qué versión (migración 0007). */
  termsAcceptedAt?: string | null;
  termsVersion?: string | null;
}

/**
 * Una orden `pending` más vieja que esto se da por abandonada: quien abrió el
 * checkout de Bold y no pagó no genera webhook, y sus cupos quedarían
 * retenidos para siempre. Bold entrega el webhook en minutos (la página de
 * éxito consulta 10 min); un aprobado que llegue después de expirar va a
 * revisión manual, igual que uno posterior a un rechazo.
 */
export const PENDING_ORDER_TTL_MINUTES = 120;

/** `datetime('now')` de SQLite (UTC, 'YYYY-MM-DD HH:MM:SS') de hace `minutes`. */
export function sqliteCutoff(minutes: number, now = Date.now()): string {
  return new Date(now - minutes * 60_000).toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Una sola transacción D1: inicializar, reservar, crear orden y leer disponibilidad.
 * INSERT de orden depende de changes() del UPDATE inmediatamente anterior:
 * sin cupos no crea orden; si INSERT falla, D1 revierte también la reserva y el init.
 * No separar estas sentencias ni intercalar escrituras entre UPDATE e INSERT.
 */
export async function createOrderAndReserve(
  db: D1Database,
  order: PendingOrderReservation,
): Promise<{ success: boolean; available?: number; requested?: number }> {
  const { contentType, contentId, eventDate, stockMax, quantity } = order;
  // Un mismo corte para las dos sentencias de expiración: lo que se libera del
  // inventario es exactamente lo que pasa a `expired`.
  const cutoff = sqliteCutoff(PENDING_ORDER_TTL_MINUTES);
  const results = await db.batch([
    // 0-1. Expirar las órdenes abandonadas de esta misma fecha y devolver sus cupos.
    db.prepare(
      `UPDATE inventory
       SET stock_reserved = stock_reserved - (
             SELECT COALESCE(SUM(quantity), 0) FROM orders
             WHERE content_type = ? AND content_id = ? AND event_date = ?
               AND status = 'pending' AND created_at < ?),
           updated_at = datetime('now')
       WHERE content_type = ? AND content_id = ? AND event_date = ?
         AND EXISTS (SELECT 1 FROM orders
             WHERE content_type = ? AND content_id = ? AND event_date = ?
               AND status = 'pending' AND created_at < ?)`
    ).bind(contentType, contentId, eventDate, cutoff, contentType, contentId, eventDate,
      contentType, contentId, eventDate, cutoff),
    db.prepare(
      `UPDATE orders
       SET status = 'expired', bold_tx_status = 'expired', updated_at = datetime('now')
       WHERE content_type = ? AND content_id = ? AND event_date = ?
         AND status = 'pending' AND created_at < ?`
    ).bind(contentType, contentId, eventDate, cutoff),
    // 2-5. Inicializar, reservar, crear la orden (solo si la reserva cambió una fila) y leer disponibilidad.
    db.prepare(
      `INSERT INTO inventory (content_type, content_id, event_date, stock_max, stock_reserved)
       SELECT ?, ?, ?, ?, 0 WHERE ? >= ?
       ON CONFLICT(content_type, content_id, event_date) DO NOTHING`
    ).bind(contentType, contentId, eventDate, stockMax, stockMax, quantity),
    db.prepare(
      `UPDATE inventory
       SET stock_reserved = stock_reserved + ?, updated_at = datetime('now')
       WHERE content_type = ? AND content_id = ? AND event_date = ?
         AND (stock_max - stock_reserved) >= ?`
    ).bind(quantity, contentType, contentId, eventDate, quantity),
    db.prepare(
      `INSERT INTO orders (bold_order_id, content_type, content_id, event_date,
         customer_email, customer_name, customer_phone, amount, currency, status, quantity, ticket_details, origen,
         experimentos, sesion_umami, customer_document_type, customer_document, customer_city, attendees,
         terms_accepted_at, terms_version)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'COP', 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1`
    ).bind(order.orderId, contentType, contentId, eventDate, order.customerEmail,
      order.customerName, order.customerPhone ?? null, order.amount, quantity, order.ticketDetails, order.origen ?? null,
      order.experimentos ?? null, order.sesionUmami ?? null,
      order.customerDocumentType ?? null, order.customerDocument ?? null, order.customerCity ?? null, order.attendees ?? null,
      order.termsAcceptedAt ?? null, order.termsVersion ?? null),
    db.prepare(
      `SELECT stock_max - stock_reserved AS available FROM inventory
       WHERE content_type = ? AND content_id = ? AND event_date = ?`
    ).bind(contentType, contentId, eventDate),
  ]);
  if (results[4].meta.changes === 1) return { success: true };
  const stock = results[5].results[0] as { available: number } | undefined;
  return { success: false, available: stock?.available ?? stockMax, requested: quantity };
}

export interface InventoryRow {
  max: number;
  reserved: number;
  available: number;
}

export async function getAvailableStock(
  db: D1Database,
  contentType: string,
  contentId: string,
  eventDate: string
): Promise<InventoryRow | null> {
  const row = await db
    .prepare(
      `SELECT stock_max, stock_reserved
       FROM inventory
       WHERE content_type = ? AND content_id = ? AND event_date = ?`
    )
    .bind(contentType, contentId, eventDate)
    .first<{ stock_max: number; stock_reserved: number }>();

  if (!row) return null;
  return {
    max: row.stock_max,
    reserved: row.stock_reserved,
    available: row.stock_max - row.stock_reserved,
  };
}

/**
 * Reserva stock atómicamente.
 * La fila debe existir (creada por ensureInventoryAndReserve o manualmente).
 * Retorna true si la reserva fue exitosa, false si no hay stock suficiente.
 */
export async function reserveStock(
  db: D1Database,
  contentType: string,
  contentId: string,
  quantity: number,
  eventDate: string
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE inventory
       SET stock_reserved = stock_reserved + ?, updated_at = datetime('now')
       WHERE content_type = ?
         AND content_id = ?
         AND event_date = ?
         AND (stock_max - stock_reserved) >= ?`
    )
    .bind(quantity, contentType, contentId, eventDate, quantity)
    .run();

  return result.meta.changes > 0;
}

/**
 * Libera stock reservado (cuando un pago falla o se rechaza).
 */
export async function releaseStock(
  db: D1Database,
  contentType: string,
  contentId: string,
  quantity: number,
  eventDate: string
): Promise<void> {
  await db
    .prepare(
      `UPDATE inventory
       SET stock_reserved = MAX(stock_reserved - ?, 0), updated_at = datetime('now')
       WHERE content_type = ? AND content_id = ? AND event_date = ?`
    )
    .bind(quantity, contentType, contentId, eventDate)
    .run();
}

/**
 * Operación atómica: inicializa la fila de inventario si no existe,
 * verifica stock disponible y reserva.
 * Retorna { success, available?, requested? }.
 */
export async function ensureInventoryAndReserve(
  db: D1Database,
  contentType: string,
  contentId: string,
  eventDate: string,
  stockMax: number,
  quantity: number
): Promise<{ success: boolean; available?: number; requested?: number }> {
  // 1. Inicializar fila si no existe (no-op si ya existe)
  await db
    .prepare(
      `INSERT INTO inventory (content_type, content_id, event_date, stock_max, stock_reserved)
       VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(content_type, content_id, event_date) DO NOTHING`
    )
    .bind(contentType, contentId, eventDate, stockMax)
    .run();

  // 2. Reserva atómica con check
  const success = await reserveStock(db, contentType, contentId, quantity, eventDate);

  if (!success) {
    // Consultar disponibilidad actual para reportar
    const stock = await getAvailableStock(db, contentType, contentId, eventDate);
    return {
      success: false,
      available: stock?.available ?? 0,
      requested: quantity,
    };
  }

  return { success: true };
}
