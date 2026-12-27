/**
 * Lo que necesita un agente (el chat de Opsroom, un MCP) para hablar de eventos y
 * pasadías sin leer HTML: texto limpio del contenido, tarifas legibles y el enlace de
 * reserva. Sin dependencias del Worker: lo usan los endpoints /api/events y
 * /api/pasadias y el script scripts/export-agent-knowledge.ts.
 */

export const SITE = 'https://varsana.com';

/** El cuerpo de un .mdoc (HTML con clases) como texto plano: títulos y párrafos en líneas, listas con «- ». */
export function plainText(html: string): string {
  return html
    .replace(/<\/(h[1-6]|p|li|ul|ol|div)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .split('\n').map((l) => l.trim().replace(/^- •\s*/, '- ')).filter(Boolean).join('\n');
}

export const cop = (n: number) => `$${n.toLocaleString('es-CO')} COP`;

/**
 * Tarifas en una línea. Una tarifa con mínimo de personas es precio POR PERSONA: se escribe
 * también el total del mínimo, para que nadie ofrezca «Pareja: $200.000» cuando la pareja
 * paga $400.000.
 */
export function pricesText(prices: { label: string; amount: number; min_quantity?: number }[] = []): string {
  return prices.map((x) => (x.min_quantity ?? 1) > 1
    ? `${x.label}: ${cop(x.amount)} por persona desde ${x.min_quantity} personas (${x.min_quantity} personas: ${cop(x.amount * (x.min_quantity ?? 1))})`
    : `${x.label}: ${cop(x.amount)}`).join(' · ');
}

/** Enlaces de la página (y reserva) en los dos idiomas. */
export function pageUrls(section: 'events' | 'pasadias' | 'hospedaje', slug: string) {
  return { url: `${SITE}/${section}/${slug}`, url_en: `${SITE}/en/${section}/${slug}` };
}
