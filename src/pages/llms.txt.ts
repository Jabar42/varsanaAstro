/** GET /llms.txt — el sitio en una página de texto para modelos (src/lib/api-publica.ts). */
import type { APIRoute } from 'astro';
import { llmsTxt } from '@/src/lib/api-publica';

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(llmsTxt(), { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
