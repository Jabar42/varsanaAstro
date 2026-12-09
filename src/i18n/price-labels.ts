/**
 * Etiquetas de tarifa (`prices[].label`) para mostrar. En el contenido las
 * etiquetas quedan SIEMPRE en español, en ambos idiomas, porque /api/checkout
 * las compara con las del Markdown español; aquí solo se traducen al pintarlas.
 * Módulo sin dependencias: lo usa también BoldPaymentButton en el cliente.
 */
const EN_PRICE_LABELS: Record<string, string> = {
  General: 'General',
  Pareja: 'Couple',
  Preventa: 'Presale',
  Adulto: 'Adult',
  Niño: 'Child',
};

export function displayPriceLabel(label: string, locale: string | undefined): string {
  if (locale !== 'en') return label;
  return EN_PRICE_LABELS[label] ?? label;
}
