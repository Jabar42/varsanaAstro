import { TE, LINEA_TE } from '@/src/lib/aportes';
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getEntry } from "astro:content";
import { createHash } from "node:crypto";
import { getDB } from "@/src/lib/d1";
import { createOrderAndReserve } from "@/src/lib/db-d1";
import { origenSano } from "@/src/lib/opsroom";
import { experimentosSanos } from "@/src/lib/experimentos";
import { sesionSana } from "@/src/lib/medicion";
import { getBoldEnvironment } from "@/src/lib/bold";
import { getAvailablePrices } from "@/src/lib/events";
import { LEGAL_VERSION } from "@/src/lib/legal-documents";
import { cleanAttendees, cleanCity, cleanDocument, isDocumentType, isValidDocument } from "@/src/lib/reserva";
import { EMAIL_RE, LIMITS, addDays, errorJSON, isAllowedOrigin, isCalendarDate, todayInBogota, withinRateLimit } from "@/src/lib/form-guard";

/** Máximo de cupos por orden: frena que un solo envío bloquee la fecha entera. */
export const MAX_PER_ORDER = 10;
/** Hasta cuántos días adelante se puede reservar un pasadía. */
export const BOOKING_HORIZON_DAYS = 365;

/** Ensure this route runs on the server (not pre-rendered). */
export const prerender = false;

/** Teléfono para el equipo (CRM, WhatsApp): indicativo + número, solo dígitos, espacios y «+». */
export function phoneOf(c: { phone?: string; dialCode?: string }): string | undefined {
  const phone = String(c.phone ?? '').replace(/[^\d]/g, '').slice(0, 20);
  if (phone.length < 6) return undefined;
  const dial = String(c.dialCode ?? '').replace(/[^\d]/g, '').slice(0, 4);
  return dial ? `+${dial} ${phone}` : phone;
}

/**
 * Errores con `code` estable que la página traduce (BoldPaymentButton → TEXTS.errors):
 * forbidden_origin · rate_limited · invalid_request · payment_unavailable · missing_customer ·
 * invalid_email · missing_document · invalid_document · missing_city · invalid_attendees · invalid_date · past_date · date_too_far · event_past · presale_ended ·
 * no_tickets · invalid_ticket · too_many · not_for_sale · insufficient_stock (+available) · server_error
 */
export const POST: APIRoute = async ({ request }) => {
  // Solo desde el sitio y con freno por IP: cada orden pendiente retiene cupos.
  if (!isAllowedOrigin(request)) return errorJSON('forbidden_origin', 'Origin not allowed', 403);
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return errorJSON('invalid_request', 'Expected application/json', 415);
  }
  if (!(await withinRateLimit('CHECKOUT_LIMITER', request))) {
    return errorJSON('rate_limited', 'Too many attempts', 429);
  }

  // Credenciales obligatorias antes de reservar cupos. El modo de pruebas de
  // webhooks se habilita explícitamente; staging NO implica pagos simulados.
  const boldApiKey = env.BOLD_API_KEY as string | undefined;
  const boldSecretKey = env.BOLD_SECRET_KEY as string | undefined;
  let validEnvironment = true;
  try { getBoldEnvironment(env); } catch { validEnvironment = false; }
  if (!boldApiKey?.trim() || !boldSecretKey?.trim() || !validEnvironment) {
    console.error('Bold credentials or BOLD_ENVIRONMENT are not configured correctly');
    return errorJSON('payment_unavailable', 'Server configuration error', 503);
  }

  // Dominio público: varsana.com sirve este Worker desde dic-2026 (el WordPress
  // anterior ya no existe ahí). Fijo, no desde PUBLIC_SITE_URL ni del request.
  const siteUrl = 'https://varsana.com';

  // ------------------------------------------------------------------
  // 1. Parse & validate request body
  // ------------------------------------------------------------------
  let body: Record<string, unknown>;
  try {
    body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid body');
  } catch {
    return errorJSON('invalid_request', 'Invalid JSON body', 400);
  }

  const { contentType, contentId, eventDate: rawEventDate, tickets, customerData, locale } = body as {
    contentType?: string;
    contentId?: string;
    eventDate?: string;
    tickets?: { label: string; quantity: number }[];
    customerData?: { email?: string; fullName?: string; phone?: string; dialCode?: string; documentType?: string; document?: string; city?: string };
    locale?: string;
  };

  if (!contentType || !['event', 'pasadia'].includes(contentType)) {
    return errorJSON('invalid_request', 'Invalid or missing contentType', 400);
  }

  if (!contentId) {
    return errorJSON('invalid_request', 'Missing contentId', 400);
  }
  // contentId es siempre el slug base en español (clave de D1 y Opsroom); un id
  // de traducción (en/<slug>) u otra ruta no es un producto válido.
  if (typeof contentId !== 'string' || contentId.includes('/')) {
    return errorJSON('invalid_request', 'Invalid contentId', 400);
  }

  if (!customerData?.email || !customerData?.fullName) {
    return errorJSON('missing_customer', 'Missing customerData (email, fullName)', 400);
  }
  customerData.email = String(customerData.email).trim();
  customerData.fullName = String(customerData.fullName).trim();
  if (!EMAIL_RE.test(customerData.email) || customerData.email.length > LIMITS.email) {
    return errorJSON('invalid_email', 'Invalid email', 400);
  }
  if (!customerData.fullName || customerData.fullName.length > LIMITS.name) {
    return errorJSON('missing_customer', 'Invalid name', 400);
  }

  // Documento y ciudad de quien paga: obligatorios (facturación). Se guardan limpios.
  if (!customerData.documentType || !String(customerData.document ?? '').trim()) {
    return errorJSON('missing_document', 'Missing document type or number', 400);
  }
  if (!isDocumentType(customerData.documentType) || !isValidDocument(customerData.documentType, customerData.document)) {
    return errorJSON('invalid_document', 'Invalid document', 400);
  }
  const customerDocument = cleanDocument(customerData.document);
  const customerCity = cleanCity(customerData.city);
  if (customerCity.length < 2) return errorJSON('missing_city', 'Missing city', 400);

  const today = todayInBogota();

  // ------------------------------------------------------------------
  // 2. Determine eventDate
  // ------------------------------------------------------------------
  let eventDate = '';

  if (contentType === 'pasadia') {
    if (!rawEventDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawEventDate)) {
      return errorJSON('invalid_date', 'eventDate is required for pasadias (YYYY-MM-DD)', 400);
    }
    if (!isCalendarDate(rawEventDate)) {
      return errorJSON('invalid_date', 'Invalid eventDate format', 400);
    }
    // Pasadías: desde mañana (hora de Colombia) y hasta un año adelante.
    if (rawEventDate <= today) return errorJSON('past_date', 'Date must be from tomorrow on', 400);
    if (rawEventDate > addDays(today, BOOKING_HORIZON_DAYS)) return errorJSON('date_too_far', 'Date too far ahead', 400);
    eventDate = rawEventDate;
  }

  // ------------------------------------------------------------------
  // 3. Validate tickets
  // ------------------------------------------------------------------
  if (!Array.isArray(tickets) || tickets.length === 0) {
    return errorJSON('no_tickets', 'At least one ticket is required', 400);
  }

  // ------------------------------------------------------------------
  // 4. Read Markdown — source of truth for price & stock
  // ------------------------------------------------------------------
  const collection = contentType === 'event' ? 'events' : 'pasadias';
  const entry = await getEntry(collection, contentId);
  if (!entry) {
    return errorJSON('invalid_request', 'Content not found', 404);
  }

  // For events, eventDate comes from the Markdown
  if (contentType === 'event') {
    const eventStart = (entry.data as Record<string, unknown>).event_start as Date | undefined;
    if (!eventStart) {
      return errorJSON('invalid_date', 'Event has no start date', 400);
    }
    eventDate = eventStart.toISOString().slice(0, 10);
    if (eventDate < today) return errorJSON('event_past', 'Event already took place', 400);
  }

  const prices = (entry.data as Record<string, unknown>).prices as
    | { label: string; amount: number; min_quantity?: number; deadline?: string }[]
    | undefined;

  if (!Array.isArray(prices) || prices.length === 0 || prices.some(p =>
    !p || typeof p.label !== 'string' || !p.label ||
    !Number.isSafeInteger(p.amount) || p.amount <= 0 ||
    !Number.isSafeInteger(p.min_quantity ?? 1) || (p.min_quantity ?? 1) < 1
  )) {
    return errorJSON('not_for_sale', 'No prices configured for this content', 400);
  }

  // Preventas y tarifas con fecha límite: el servidor solo vende las vigentes
  // (una página abierta desde antes o una llamada directa no compra preventa vencida).
  let catalog = prices;
  if (contentType === 'event') {
    const eventStart = (entry.data as Record<string, unknown>).event_start as Date;
    catalog = getAvailablePrices(
      prices.map((p) => ({ ...p, deadline: p.deadline ? new Date(p.deadline) : undefined })),
      eventStart,
    ) as typeof prices;
    if (catalog.length === 0) return errorJSON('not_for_sale', 'No prices available anymore', 409);
    const expired = (tickets as { label?: unknown }[]).find((t) =>
      t && typeof t.label === 'string' && prices.some((p) => p.label === t.label) && !catalog.some((p) => p.label === t.label));
    if (expired) return errorJSON('presale_ended', 'This price is no longer available', 409);
  }

  // Contrato de tarifas: con una única categoría base (min_quantity=1),
  // las etiquetas de mínimos superiores son alias de volumen (General/Pareja).
  // Varias categorías base siguen siendo tickets independientes (Adulto/Niño,
  // Preventa/General/Pareja); sus escalas se resuelven sólo por su etiqueta.
  const baseLabels = new Set(catalog.filter(p => (p.min_quantity ?? 1) === 1).map(p => p.label));
  const singleBase = baseLabels.size === 1 ? [...baseLabels][0] : undefined;
  const grouped = new Map<string, number>();
  let totalQuantity = 0;
  for (const ticket of tickets) {
    if (!ticket || typeof ticket !== 'object' || typeof ticket.label !== 'string' ||
        !catalog.some(p => p.label === ticket.label)) {
      return errorJSON('invalid_ticket', 'Invalid ticket label', 400);
    }
    if (!Number.isSafeInteger(ticket.quantity) || ticket.quantity < 1 ||
        !Number.isSafeInteger(totalQuantity + ticket.quantity)) {
      return errorJSON('invalid_ticket', `Invalid quantity for "${ticket.label}"`, 400);
    }
    totalQuantity += ticket.quantity;
    const group = singleBase ?? ticket.label;
    grouped.set(group, (grouped.get(group) ?? 0) + ticket.quantity);
  }
  if (totalQuantity > MAX_PER_ORDER) {
    return errorJSON('too_many', `At most ${MAX_PER_ORDER} per order`, 400, { max: MAX_PER_ORDER });
  }

  // Agregar antes de elegir escala impide cambiar el precio dividiendo líneas.
  // Nunca usar amount del cliente; guardar únicamente los detalles resueltos.
  const resolvedTickets: { label: string; quantity: number; amount: number; aporte?: true }[] = [];
  let totalAmount = 0;
  for (const [label, quantity] of grouped) {
    const price = catalog.filter(p => singleBase !== undefined || p.label === label)
      .sort((a, b) => (b.min_quantity ?? 1) - (a.min_quantity ?? 1))
      .find(p => quantity >= (p.min_quantity ?? 1));
    if (!price || !Number.isSafeInteger(price.amount * quantity) ||
        !Number.isSafeInteger(totalAmount + price.amount * quantity)) {
      return errorJSON('invalid_ticket', 'No eligible price or unsafe total amount', 400);
    }
    totalAmount += price.amount * quantity;
    resolvedTickets.push({ label: price.label, quantity, amount: price.amount });
  }

  // Té opcional para la aldea: 0 o 1, al precio del servidor. No ocupa cupo ni cambia la tarifa.
  if (body.aporteTes !== undefined && body.aporteTes !== 0 && body.aporteTes !== 1) {
    return errorJSON('invalid_request', 'Invalid aporteTes', 400);
  }
  if (body.aporteTes === 1) {
    totalAmount += TE;
    resolvedTickets.push({ label: LINEA_TE, quantity: 1, amount: TE, aporte: true });
  }

  // Acompañantes (opcional): como mucho uno por cada cupo además de quien paga.
  const attendees = cleanAttendees(body.attendees, totalQuantity - 1);
  if (attendees === null) return errorJSON('invalid_attendees', 'Invalid attendees', 400);

  // stock_max is required in both events and pasadias schemas
  const stockMax = (entry.data as Record<string, unknown>).stock_max as number | undefined;
  if (typeof stockMax !== 'number' || !Number.isSafeInteger(stockMax) || stockMax < 1) {
    return errorJSON('not_for_sale', 'Content has no stock_max defined', 400);
  }

  // ------------------------------------------------------------------
  // 5. Generate order-id
  // ------------------------------------------------------------------
  // Referencia opaca, única y menor al límite de 60 caracteres de Bold.
  const orderId = `${contentType}-${crypto.randomUUID()}`;

  // ------------------------------------------------------------------
  // 6. Generate integrity-signature (SHA256)
  // ------------------------------------------------------------------
  const signatureInput = `${orderId}${totalAmount}COP${boldSecretKey}`;
  const integritySignature = createHash('sha256').update(signatureInput).digest('hex');

  // ------------------------------------------------------------------
  // 7. Inicialización + reserva + orden: una única transacción D1 batch.
  // ------------------------------------------------------------------
  const db = getDB(env);

  try {
    const result = await createOrderAndReserve(db, {
      orderId, contentType, contentId, eventDate, stockMax,
      quantity: totalQuantity, amount: totalAmount,
      customerEmail: customerData.email, customerName: customerData.fullName,
      customerPhone: phoneOf(customerData),
      origen: origenSano(body.origen) || null,
      experimentos: experimentosSanos(body.experimentos),
      sesionUmami: sesionSana(body.sesion),
      ticketDetails: JSON.stringify(resolvedTickets),
      customerDocumentType: customerData.documentType, customerDocument, customerCity,
      attendees: attendees.length ? JSON.stringify(attendees) : null,
      // Constancia de la casilla de políticas. Solo si el formulario dice que se marcó: nunca se presume.
      termsAcceptedAt: body.acceptedTerms === true ? new Date().toISOString() : null,
      termsVersion: body.acceptedTerms === true ? LEGAL_VERSION : null,
    });
    if (!result.success) {
      return errorJSON('insufficient_stock', 'Insufficient stock', 409, {
        available: Math.max(0, result.available ?? 0),
        requested: result.requested,
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : JSON.stringify(err);
    console.error('Atomic order creation error:', message);
    return errorJSON('server_error', 'Failed to create order', 500);
  }


  // ------------------------------------------------------------------
  // 9. Return signed payload to the frontend
  // ------------------------------------------------------------------
  const description = (entry.data as Record<string, unknown>).title as string;

  // Quien compra desde /en vuelve a la página de resultado en inglés.
  const redirectionUrl = `${siteUrl}${locale === 'en' ? '/en' : ''}/pago/exito`;

  new URL(redirectionUrl);

  const payload = {
    orderId,
    amount: totalAmount,
    currency: 'COP',
    integritySignature,
    apiKey: boldApiKey,
    description,
    redirectionUrl,
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
