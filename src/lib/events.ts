/**
 * Helpers de lectura para la colección de eventos.
 * - getUpcomingEvents: consulta la colección de Astro Content, filtra por
 *   locale (con fallback a español), descarta eventos cuyo event_end (o
 *   event_start) ya pasó, y ordena por fecha más próxima.
 * - getAvailablePrices / getCurrentPrice: implementan la lógica de precios
 *   escalonados (early bird → regular) según deadlines.
 */
import { getLocalizedCollection } from '@/src/lib/content-locale';

/**
 * Obtiene todos los eventos de la colección, filtra los pasados
 * y los ordena por fecha de inicio (más cercanos primero).
 * Usa event_end si está disponible, o event_start como fecha final.
 */
export async function getUpcomingEvents(locale = 'es') {
  // Las fechas del contenido son días (medianoche UTC): se comparan como días
  // en hora de Colombia (UTC-5). Antes el evento desaparecía a las 7 p. m. del día anterior.
  const today = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);

  // Una entrada por evento: la traducción si existe, si no la española.
  // Enlazar y pagar con baseSlug(event), nunca con event.id.
  const sourceEvents = await getLocalizedCollection('events', locale);

  return sourceEvents
    .filter(event => {
      // Convocatorias internas (listado: false): solo por enlace directo.
      if (event.data.listado === false) return false;
      const eventEnd = event.data.event_end
        ? new Date(event.data.event_end)
        : new Date(event.data.event_start);
      return eventEnd.toISOString().slice(0, 10) >= today;
    })
    .sort((a, b) => {
      return new Date(a.data.event_start).getTime() - new Date(b.data.event_start).getTime();
    });
}

/**
 * Retorna solo los precios cuyo deadline efectivo (deadline explícito
 * o event_start como fallback) aún no ha pasado.
 */
export function getAvailablePrices(
  prices: { label: string; amount: number; deadline?: Date }[],
  eventStart: Date,
): { label: string; amount: number; deadline?: Date }[] {
  if (!prices || prices.length === 0) return [];
  const now = new Date();
  return prices.filter(price => {
    const effectiveDeadline = price.deadline
      ? new Date(price.deadline)
      : new Date(eventStart);
    return effectiveDeadline > now;
  });
}

/**
 * Retorna el precio base (el de menor min_quantity o el primero).
 * Para mostrar en el sidebar como precio "desde".
 */
export function getBasePrice(
  prices: { label: string; amount: number; min_quantity?: number }[],
) {
  if (!prices || prices.length === 0) return null;
  const sorted = [...prices].sort((a, b) => (a.min_quantity ?? 1) - (b.min_quantity ?? 1));
  return sorted[0];
}

/**
 * Determina el precio vigente basado en los deadlines.
 * Retorna el primer precio cuyo deadline no ha pasado, o el último si todos pasaron.
 * Si se proporciona eventStart, se usa como deadline implícito para precios sin deadline.
 */
export function getCurrentPrice<P extends { label: string; amount: number; deadline?: Date }>(
  prices: P[],
  eventStart?: Date,
): P | null {
  if (!prices || prices.length === 0) return null;

  const now = new Date();

  // Buscamos el primer precio con deadline futuro
  const activePrice = prices.find(price => {
    const effectiveDeadline = price.deadline
      ? new Date(price.deadline)
      : (eventStart ? new Date(eventStart) : null);
    if (!effectiveDeadline) return false;
    return effectiveDeadline > now;
  });

  // Si no hay ninguno con deadline futuro, devolvemos el último (que suele ser el Regular)
  return activePrice || prices[prices.length - 1];
}
