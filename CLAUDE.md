# CLAUDE.md

Guía para Claude Code en el repositorio varsanaAstro.

## Commands

```bash
npm install              # Instalar dependencias
npm run dev              # Dev server (port 3000)
npm run build            # Build producción
npm run test:bold        # Regresiones de pagos Bold
npm run lint             # astro check (tipos en .astro/.ts) + lint de clases Tailwind
```

## Idiomas (i18n)

- Español por defecto, inglés bajo `/en/...`. **La URL manda**: nunca se redirige una URL concreta por cookie. Solo la raíz `/` redirige a `/en` si la cookie `varsana_locale` dice `en` o, en la primera visita, si el navegador prefiere inglés.
- La cookie la fija el servidor en cada página HTML (último idioma visto). No hay JavaScript involucrado en el cambio de idioma: el botón es un enlace a la misma página en el otro idioma (`data-astro-reload`).
- `/en/x` se reescribe internamente a `/x` con `Astro.locals.locale = 'en'`. En páginas y componentes: `const locale = getLocale(Astro); const t = useTranslations(locale); const l = (p) => localizePath(locale, p);` (todo en `src/i18n/utils.ts`). Usa `l()` para TODO enlace interno y `formatDate`/`formatCOP` para fechas y dinero.
- Textos compartidos en `src/i18n/translations.ts`; textos por página en `src/i18n/dictionaries/<pagina>.ts` (se cargan solos, namespace = nombre de archivo, fusión profunda). Para `<Layout>` el canonical/hreflang se calculan con `Astro.originPathname`.
- URLs sin barra final (el middleware redirige 301 `/x/` → `/x`). Sitemap dinámico en `src/pages/sitemap.xml.ts` y `public/robots.txt`.

## Scripts de cliente y ClientRouter

El layout usa `<ClientRouter />`: los `<script>` de componentes se ejecutan **una sola vez por sesión**. Toda inicialización debe ir en `document.addEventListener('astro:page-load', ...)` y limpiar timers/listeners en `astro:before-swap` (ver `HeroBanner.astro`, `SplitSection.astro`, `AnnouncementBar.astro`).

## Arquitectura

Astro 6 en **modo SSR** (`output: 'server'`), desplegado en **Cloudflare Workers** via `@astrojs/cloudflare`. Worker name: `varsana-co`.

**Ramas activas:**
- `main` — producción (Cloudflare Workers)
- `redesign/el-umbral` — rediseño. Por instrucción de Jaime del 2026-12-03, las nuevas solicitudes de cambio van aquí; no publicarlas en `main` sin autorización.
- `test/hermes-widget` — integración del widget de chat con Hermes Agent vía `@tp3/chat-widget`

Antes de implementar solicitudes: `git fetch origin`, contrastar `origin/main...redesign/el-umbral` e integrar contenido aprobado que falte sin reponer la maquetación antigua. Una solicitud aplicada en rediseño no está publicada: no marcar `hecho` en D1 hasta verificar producción. Evidencia y bloqueantes por código en `docs/change-requests/`.

### Workers del ecosistema varsana

| Worker | URL | Backend | Función |
|--------|-----|---------|---------|
| `varsana-co` | `varsana-co.iaforchange.workers.dev` | Este repo | Sitio Astro SSR + API + D1 + R2 |
| `varsana-chat` | `varsana-chat.iaforchange.workers.dev` | Hermes Agent (perfil `varsana-servicio-al-cliente`) | Agente IA (Ananda) — responde consultas de clientes |

### Content Collections

Tres colecciones en `src/content/` (Zod + Markdoc):
- **`events/`** — retiros con `event_start`, `stock_max`, `prices` con deadlines
- **`pasadias/`** — experiencias de un día con `duration`, `category`, `meeting_point`
- **`nosotros/`** — equipo con `role`, social links

### API Endpoints

| Endpoint | Método | Función |
|----------|--------|---------|
| `/api/checkout` | POST | Crea orden Bold + reserva stock en D1 |
| `/api/webhook/bold` | POST | Recibe webhooks de Bold (HMAC-SHA256) |
| `/api/verify-payment` | POST | Sólo consulta estado D1; ignora estado del redirect, nunca confirma pagos |
| `/api/order-status` | GET | Consulta estado de orden en D1 |
| `/api/events` | GET | Lista eventos futuros (usado por el agente) |
| `/api/pasadias` | GET | Lista pasadías (usado por el agente) |
| `/api/images/[...key]` | GET/POST | Servicio de imágenes desde R2; POST requiere `Authorization: Bearer $IMAGES_UPLOAD_TOKEN` |
| `/api/contact` | POST | Formulario de contacto → D1 (`contacts`) + Telegram. Honeypot `website`, escape HTML |
| `/sitemap.xml` | GET | Sitemap dinámico (ambos idiomas) |

### Database (D1)

**D1** (`varsana-db`) con binding `DB`. Tablas: `inventory` (stock_max, stock_reserved), `orders` (bold_order_id, status, ticket_details) y `contacts` (formulario). Esquema en `db/schema.sql`; aplicar cambios con `wrangler d1 execute varsana-db --remote --file db/schema.sql`.


El acceso se hace via `import { env } from "cloudflare:workers"` → `env.DB` (D1Database). El wrapper está en `src/lib/d1.ts`. Las operaciones de inventario atómico en `src/lib/db-d1.ts`.

### R2 (Imágenes)

Bucket `varsana-images` con binding `VARSANA_IMAGES`. La API `/api/images/[...key]` maneja subida y servicio.

### Widget de Chat

El sitio usa `@tp3/chat-widget` (v0.2.0, npm) conectado al plugin `hermes-webchat` del perfil Hermes `varsana-servicio-al-cliente`. Integrado en la rama `test/hermes-widget`.

### Variables de entorno

```bash
BOLD_API_KEY            # Bold public key (secret)
BOLD_SECRET_KEY         # Bold secret key (secret, para HMAC)
BOLD_ENVIRONMENT        # production (default) o test explícito; no inferir de ENVIRONMENT
PUBLIC_SITE_URL         # URL canónica (varsana-co.iaforchange.workers.dev)
RESEND_API_KEY          # Resend para emails transaccionales (secret)
RESEND_FROM_EMAIL       # Email remitente
TELEGRAM_BOT_TOKEN      # Notificaciones admin (secret)
TELEGRAM_CHAT_ID        # Chat destino Telegram (secret)
IMAGES_UPLOAD_TOKEN     # Token Bearer para POST /api/images (secret; sin él la subida queda deshabilitada)
PUBLIC_DONATION_URL     # URL de donación (var en wrangler.jsonc)
```

Secretos: `wrangler secret put <NOMBRE>`. En local, `.dev.vars` (ignorado por git).

### Design System

Tailwind v4 con tokens en `src/styles/design-tokens.css`:
- `--color-rausch` (#52185B) — logo, enlaces de texto y etiquetas; no botones
- `--color-forest-dark` (#5A7A04) — botones `.btn`; hover `--color-forest-deep` (#435C03)
- `--color-saffron` (#F7941E) — accent
- `--color-forest` (#779B05) — nature
- `--color-sacred-sand` (#FAF9F6) — background
- `--font-display` / `--font-sans` — Proza Libre / Inter

### Tool-calling del agente

El agente Ananda (perfil Hermes `varsana-servicio-al-cliente`) consulta los endpoints `/api/events` y `/api/pasadias` via tool-calling para dar datos reales a los usuarios del chat.

### Agregar un evento nuevo

1. Crear `src/content/events/<slug>.mdoc` con frontmatter y contenido markdown
2. Tests + lint + build; commit y push a `main` (Cloudflare Git Integration)
3. El agente lo detecta automáticamente en la próxima consulta

### Pagos y publicación

Leer `docs/bold-payments.md`. Sólo el webhook autenticado con referencia/importe/moneda válidos muta estados de pago. El navegador sólo consulta. No existe una tercera llave de webhook. `test` sólo en un Worker con D1/notificaciones separados. **Nunca `npm run deploy` ni `wrangler deploy` manual**: publicar por commit + push `main` y verificar `https://varsana-co.iaforchange.workers.dev`.
