// Grabador de sesiones de Umami servido desde el propio dominio. Ver src/lib/medicion.ts.
import type { APIRoute } from 'astro';
import { servirGrabador } from '@/src/lib/medicion';

export const prerender = false;

export const GET: APIRoute = () => servirGrabador();
