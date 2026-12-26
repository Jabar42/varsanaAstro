/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Fijado por src/middleware.ts para toda página HTML. */
    locale?: 'es' | 'en';
    /** Variante de cada experimento activo para este visitante (src/lib/experimentos.ts). */
    variantes?: Record<string, string>;
  }
}

declare namespace Cloudflare {
  interface Env {
    [key: string]: unknown;
    // Assets (required by @astrojs/cloudflare)
    ASSETS: Fetcher;
    // Variables (wrangler.jsonc vars)
    ENVIRONMENT: string;
    /** Explicit Bold mode; absent defaults to production (not ENVIRONMENT). */
    BOLD_ENVIRONMENT?: 'production' | 'test';
    /** URL wss:// del chat web: plugin chatweb de Opsroom Varsana (…/e/varsana/chatweb). */
    PUBLIC_HERMES_WS_URL: string;
    /** Webhook del flujo de Opsroom que convierte cada solicitud de cambio en tarea. */
    OPSROOM_SOLICITUDES_URL?: string;
    /** Webhook del flujo «Ventas del sitio (Bold)»: tarea por venta/revisión y comprador al CRM. */
    OPSROOM_VENTAS_URL?: string;
    /** Webhook del flujo «Contactos del sitio»: lead en el CRM y tarea por cada mensaje. */
    OPSROOM_CONTACTOS_URL?: string;
    /** Webhook del flujo «Voluntariado del sitio»: tarea por postulación y lead «Postulante a voluntariado». */
    OPSROOM_VOLUNTARIADO_URL?: string;
    /** Webhook del flujo «Aportes del sitio»: persona y aporte al CRM. */
    OPSROOM_APORTES_URL?: string;
    // Workers Rate Limiting (wrangler.jsonc → ratelimits)
    CONTACT_LIMITER?: RateLimit;
    CHECKOUT_LIMITER?: RateLimit;
    CHANGE_REQUEST_LIMITER?: RateLimit;
    VOLUNTEER_LIMITER?: RateLimit;
    // D1
    DB: D1Database;
    // R2
    VARSANA_IMAGES: R2Bucket;
    // Secrets
    BOLD_API_KEY: string;
    BOLD_SECRET_KEY: string;
    PUBLIC_SITE_URL: string;
    RESEND_API_KEY: string;
    RESEND_FROM_EMAIL: string;
    TELEGRAM_BOT_TOKEN: string;
    TELEGRAM_CHAT_ID: string;
    /** Clave `x-flujo-clave` del webhook de solicitudes en Opsroom. */
    OPSROOM_SOLICITUDES_CLAVE?: string;
    /** Clave `x-flujo-clave` del webhook de ventas en Opsroom. */
    OPSROOM_VENTAS_CLAVE?: string;
    /** Clave `x-flujo-clave` del webhook de contactos en Opsroom. */
    OPSROOM_CONTACTOS_CLAVE?: string;
    /** Clave `x-flujo-clave` del webhook de voluntariado en Opsroom. */
    OPSROOM_VOLUNTARIADO_CLAVE?: string;
    /** Token requerido en `Authorization: Bearer` para POST /api/images. */
    IMAGES_UPLOAD_TOKEN: string;
  }
}

/**
 * Virtual module interno de Astro 6 (content layer data store).
 * Astro lo registra en Vite (`DATA_STORE_VIRTUAL_ID`) pero no publica su
 * declaración de tipos, así que `astro check` falla con TS2307 en
 * `src/pages/api/collections.ts`. El valor por defecto es el store aplanado
 * con `devalue` (o un `Map` en dev); se tipa de forma laxa a propósito
 * porque es API interna y su forma cambia entre versiones.
 */
declare module 'astro:data-layer-content' {
  const dataStore: any;
  export default dataStore;
}
