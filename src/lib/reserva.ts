/**
 * Datos de quien reserva y de quienes lo acompañan: reglas iguales en el navegador
 * (BoldPaymentButton) y en el servidor (/api/checkout). Sin dependencias del Worker.
 *
 * - Documento y ciudad de quien paga: obligatorios, para la facturación.
 * - Acompañantes: opcionales. Sirven para la lista de asistentes que ve el equipo.
 * Ninguno de estos datos viaja a Telegram, a los correos ni a la nota del CRM: solo
 * quedan en D1 y los lee Opsroom por /api/reservas (con clave).
 */

export const DOCUMENT_TYPES = ['CC', 'CE', 'TI', 'PA', 'NIT'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const BOOKING_LIMITS = { document: 20, city: 80, attendeeName: 120 } as const;

export function isDocumentType(v: unknown): v is DocumentType {
  return typeof v === 'string' && (DOCUMENT_TYPES as readonly string[]).includes(v);
}

/** El número como se guarda: mayúsculas, sin espacios, puntos ni guiones. */
export function cleanDocument(v: unknown): string {
  return String(v ?? '').toUpperCase().replace(/[\s.\-]/g, '').slice(0, 40);
}

/** Pasaporte: letras y números. Los demás: solo números. Entre 5 y 20 caracteres. */
export function isValidDocument(type: unknown, value: unknown): boolean {
  if (!isDocumentType(type)) return false;
  const doc = cleanDocument(value);
  if (doc.length < 5 || doc.length > BOOKING_LIMITS.document) return false;
  return type === 'PA' ? /^[A-Z0-9]+$/.test(doc) : /^\d+$/.test(doc);
}

/** Una línea de texto escrita por una persona: sin caracteres de control ni «<>», espacios simples. */
export function cleanLine(v: unknown, max: number): string {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export const cleanCity = (v: unknown) => cleanLine(v, BOOKING_LIMITS.city);

export interface Attendee {
  name: string;
  document?: string;
}

/**
 * Acompañantes tal como se guardan. Las filas sin nombre se descartan (el paso es opcional).
 * Devuelve `null` si lo recibido no es una lista de acompañantes o trae más de `max`.
 */
export function cleanAttendees(raw: unknown, max: number): Attendee[] | null {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.length > Math.max(0, max)) return null;
  const list: Attendee[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const { name, document } = item as { name?: unknown; document?: unknown };
    if (name !== undefined && typeof name !== 'string') return null;
    if (document !== undefined && typeof document !== 'string') return null;
    const cleanName = cleanLine(name, BOOKING_LIMITS.attendeeName);
    if (!cleanName) continue;
    const doc = cleanDocument(document).replace(/[^A-Z0-9]/g, '').slice(0, BOOKING_LIMITS.document);
    list.push(doc ? { name: cleanName, document: doc } : { name: cleanName });
  }
  return list;
}
