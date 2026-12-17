// Script del contador de visitas servido desde el propio dominio. Ver src/lib/medicion.ts.
import type { APIRoute } from 'astro';
import { servirScript } from '@/src/lib/medicion';

export const prerender = false;

export const GET: APIRoute = () => servirScript();
