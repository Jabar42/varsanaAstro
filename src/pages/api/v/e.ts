// Envío de eventos del contador de visitas, reenviado a Umami con la IP del visitante. Ver src/lib/medicion.ts.
import type { APIRoute } from 'astro';
import { reenviarEvento } from '@/src/lib/medicion';

export const prerender = false;

export const POST: APIRoute = ({ request }) => reenviarEvento(request);
