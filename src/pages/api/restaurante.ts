/**
 * GET /api/restaurante — el restaurante campestre para agentes (fuente «restaurante» de /openapi.json). Sale de los
 * textos de la página /restaurante-campestre (i18n/dictionaries/restaurantePage.ts): sin segunda copia. No hay carta,
 * precios ni horarios publicados, así que no se dicen. `?locale=en` lo da en inglés.
 */
import type { APIRoute } from 'astro';
import { es, en } from '@/src/i18n/dictionaries/restaurantePage';
import { SITE } from '@/src/lib/agent-api';

export const prerender = false;

export function restaurante(locale: 'es' | 'en') {
  const p = locale === 'en' ? en : es;
  return {
    nombre: p.banner.title,
    resumen: p.metaDescription,
    descripcion: p.text,
    cocina: locale === 'en' ? 'Vegetarian' : 'Vegetariana',
    servicios: p.services,
    ubicacion: p.location,
    url: `${SITE}/restaurante-campestre`,
    url_en: `${SITE}/en/restaurante-campestre`,
  };
}

export const GET: APIRoute = ({ request }) => {
  const locale = new URL(request.url).searchParams.get('locale') === 'en' ? 'en' : 'es';
  return new Response(JSON.stringify(restaurante(locale)), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
  });
};
