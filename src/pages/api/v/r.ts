// Trozos de grabación de sesión, reenviados a Umami con la IP del visitante. Ver src/lib/medicion.ts.
import type { APIRoute } from 'astro';
import { reenviarGrabacion } from '@/src/lib/medicion';

export const prerender = false;

export const POST: APIRoute = ({ request }) => reenviarGrabacion(request);
