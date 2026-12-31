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

Astro 6 en **modo SSR** (`output: 'server'`), desplegado en **Cloudflare Workers** via `@astrojs/cloudflare`. Worker name: `varsana-co`. **Dominio público: `https://varsana.com`** (y `www.varsana.com`), que sirve este Worker; `varsana-co.iaforchange.workers.dev` es la URL directa del Worker y sigue funcionando. `varsana.co` es otro negocio.

**Ramas activas:**
- `main` — producción (Cloudflare Workers)
- `redesign/el-umbral` — rediseño «El umbral». Integrado en `main` el 2026-12-08 por instrucción de Jaime. Desde el 2026-12-03 las nuevas solicitudes de cambio van aquí primero; no publicarlas en `main` sin autorización.
- `test/hermes-widget` — histórica (widget contra Hermes); el chat ya no usa Hermes.

Antes de implementar solicitudes: `git fetch origin`, contrastar `origin/main...redesign/el-umbral` e integrar contenido aprobado que falte sin reponer la maquetación antigua. Una solicitud aplicada en rediseño no está publicada: no marcar `hecho` en D1 hasta verificar producción. Evidencia y bloqueantes por código en `docs/change-requests/`.

### Workers del ecosistema varsana

| Worker | URL | Backend | Función |
|--------|-----|---------|---------|
| `varsana-co` | `varsana-co.iaforchange.workers.dev` | Este repo | Sitio Astro SSR + API + D1 + R2 |
| Opsroom Varsana | `opsroom.varsana.com` (VPS, pila `varsana`, puerto 4430; túnel `opsroom-varsana` de la cuenta Cloudflare Tp3) | Opsroom: plugins `chatweb` + `atencion` + `crm`/`flujos` | Chat web del sitio y tareas de las solicitudes de cambio |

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
| `/api/events` | GET | Próximos eventos (máx. 5; `?slug=` uno). Para agentes: `url`/`url_en`, `tarifas_texto`, `detalle` (texto plano) y `cupos_disponibles` (D1; `null` si falla) |
| `/api/pasadias` | GET | Pasadías (`[collection].ts`) con `url`/`url_en`, `tarifas_texto` y `detalle`; `?slug=…&fecha=AAAA-MM-DD` agrega `cupos_disponibles` de ese día |
| `/api/images/[...key]` | GET/POST | Servicio de imágenes desde R2; POST requiere `Authorization: Bearer $IMAGES_UPLOAD_TOKEN` |
| `/api/aportes` | POST/GET | Aportes voluntarios de `/donar`: POST guarda en D1 (`donations`) y firma el monto para Bold; GET `?ref=` consulta el estado |
| `/api/contact` | POST | Formulario de contacto → D1 (`contacts`) + Telegram. Honeypot `website`, escape HTML |
| `/api/volunteer` | POST | Postulación al voluntariado (`/voluntariado/postular`) → D1 (`volunteer_applications`) + Telegram + Opsroom. JSON, honeypot `website` |
| `/api/voluntariado-pago` | POST/GET | Pago del aporte del voluntariado (`/pago/voluntariado?t=`): POST abre un intento en `volunteer_payments` y firma el monto guardado en la postulación; GET `?t=` dice si la postulación está `paid`/`pending`/`closed` (lo consulta el flujo de Opsroom antes del recordatorio) y GET `?ref=` el estado de un intento |
| `/sitemap.xml` | GET | Sitemap dinámico (ambos idiomas) |

### Database (D1)

**D1** (`varsana-db`) con binding `DB`. Tablas: `inventory` (stock_max, stock_reserved), `orders` (bold_order_id, status, ticket_details), `donations` (aportes voluntarios de `/donar`), `contacts` (formulario), `volunteer_applications` (postulaciones al voluntariado: columnas para filtrar + `datos` JSON completo; desde la migración `0009`, su enlace de pago `pago_token`, el `aporte` y si quedó pagada) y `volunteer_payments` (un intento de pago del aporte por fila). En una base creada antes de la `0009`, aplicar esa migración antes de `db/schema.sql`. Esquema en `db/schema.sql`, idempotente (todo `IF NOT EXISTS`: se puede aplicar entero las veces que haga falta); aplicar con `wrangler d1 execute varsana-db --remote --file db/schema.sql`. `change_requests` y sus cambios viven aparte, en `db/migrations/`.


El acceso se hace via `import { env } from "cloudflare:workers"` → `env.DB` (D1Database). El wrapper está en `src/lib/d1.ts`. Las operaciones de inventario atómico en `src/lib/db-d1.ts`.

### R2 (Imágenes)

Bucket `varsana-images` con binding `VARSANA_IMAGES`. La API `/api/images/[...key]` maneja subida y servicio.

### Widget de Chat

El sitio usa `@tp3/chat-widget` 0.6.2 (tarball del release de GitHub `Jabar42/chat-widget`: npm sigue en 0.2.5 hasta configurar el trusted publisher; 0.5.0 reanuda la sesión de Opsroom con `history` y muestra `awayMessage`) en `src/layouts/Layout.astro`, conectado a `PUBLIC_HERMES_WS_URL` = `wss://opsroom.varsana.com/e/varsana/chatweb`: el plugin `chatweb` del espacio `varsana` de Opsroom. Responde el agente de Atención de ese espacio (canal `web`); si no puede, la conversación pasa al equipo en Conversaciones. Orígenes autorizados en chatweb: `https://varsana.com`, `https://www.varsana.com` y `https://varsana-co.iaforchange.workers.dev`. Un dominio nuevo del sitio hay que autorizarlo allí (máx. 10, sin ruta); si no, el chat muestra error. `varsana.com` sirve este mismo Worker.

### Pagos Bold → Opsroom, Telegram, correo y Umami

Contrato completo en `docs/bold-payments.md`. Venta aprobada: Telegram + correo + tarea y comprador en Opsroom (flujo «Ventas del sitio (Bold)», `OPSROOM_VENTAS_URL` + secret `OPSROOM_VENTAS_CLAVE`). Revisión manual: Telegram + tarea, una vez por orden. Órdenes `pending` de más de 2 h expiran y devuelven cupos en el siguiente checkout de esa fecha. Umami: eventos `checkout` y `pago-aprobado`.

### Aportes voluntarios («Invítanos un té»)

Etapa 2 (26-dic): invitación al aporte en `/pago/exito` (solo con el pago confirmado) y al pie de cada artículo del blog; y casilla «Sumar un té» en el checkout de reservas (`aporteTes` 0|1 → línea `LINEA_TE` con `aporte: true` en `ticket_details`, sin cupo; `/api/reservas` la entrega en `aporte`, fuera de `entradas`).

`/donar` (ES/EN) tiene el formulario `AporteForm.tsx`: selector de tés con − y + (de 1 a `TES_MAX`, empieza en 3; `TE` = $6.000 desde el 26-dic; el precio vive solo en esa constante) o un monto libre entre $1.000 y $5.000.000, con nombre y correo. Reglas en `src/lib/aportes.ts` (sin dependencias del Worker; las usan igual la página y `POST /api/aportes`). El aporte vive en la tabla `donations` (migración `0008`), no en `orders`: no reserva cupos. El webhook de Bold reconoce la referencia `aporte-<UUID>` y lo pasa a `src/lib/aporte-pago.ts`: Telegram, agradecimiento por Resend, nota en el CRM por el flujo «Aportes del sitio» (`OPSROOM_APORTES_URL` + secret `OPSROOM_APORTES_CLAVE`; tarea solo si el aporte llega a `APORTE_ALTO` o el agradecimiento falló) y evento `aporte-recibido` en Umami. Retorno de Bold: `/donar/gracias`. Se dice «aporte», nunca «donación»: no se ofrece certificado ni beneficio tributario.

### Formularios públicos (contacto, voluntariado, solicitudes, reserva)

`src/lib/form-guard.ts` es común a los tres: solo se aceptan envíos con `Origin` del sitio (varsana.com, www, el `*.workers.dev`, localhost), límite por IP con Workers Rate Limiting (`CONTACT_LIMITER` 5/min, `CHECKOUT_LIMITER` 10/min, `CHANGE_REQUEST_LIMITER` 10/min, `VOLUNTEER_LIMITER` 5/min en `wrangler.jsonc`), y errores con `code` estable que cada página traduce (ES/EN). Contacto → D1 + Telegram + Opsroom (flujo «Contactos del sitio»: tarea y lead NUEVO; `OPSROOM_CONTACTOS_URL` + secret `OPSROOM_CONTACTOS_CLAVE`); si D1 falla, el mensaje no se pierde si Opsroom lo recibió. Checkout: `Content-Type: application/json`, máximo 10 cupos por orden, pasadías desde mañana (hora de Colombia) hasta un año, eventos no pasados y preventas vigentes (`getAvailablePrices`), retorno `/en/pago/exito` para quien compra en inglés.

### Postulación al voluntariado → Opsroom

`/voluntariado/postular` (ES/EN) es un formulario de 5 pasos (fechas · quién eres · qué traes · por qué Varsana · redes y envío) con borrador en `localStorage` (sin datos de salud) y revisión final. La validación vive en `src/lib/volunteer.ts` (`checkApplication`, sin dependencias del Worker) y la usan igual la página y `POST /api/volunteer`; los errores son códigos por campo (`fields`) que traduce `i18n/dictionaries/voluntariadoForm.ts`. El aporte estimado usa `APORTE_TIERS`, que una prueba compara con las tarifas publicadas en `/voluntariado`. El endpoint guarda en D1, avisa por Telegram (sin datos de salud) y crea una tarea en Opsroom por el flujo «Voluntariado del sitio» (`OPSROOM_VOLUNTARIADO_URL` + secret `OPSROOM_VOLUNTARIADO_CLAVE`; en el VPS `/root/vs-op/flujo-voluntariado.py`): tarea `Voluntariado · nombre · fechas` y lead NUEVO/WEB con cargo «Postulante a voluntariado» y el país como ciudad. Si D1 falla, se responde éxito solo si Opsroom la recibió.

### Pago del aporte del voluntariado (regla de Varsana del 31-dic-2026)

Aceptar una postulación no reserva: **el cupo solo se asegura con el pago del 100 % del aporte antes de llegar**. Lo dicen `/voluntariado`, el formulario, el acuse y la aceptación.

- Cada postulación guardada lleva un enlace propio (`pago_token`, `src/lib/voluntariado-pago.ts`) a `/pago/voluntariado?t=…`. Va en la aceptación que manda el flujo (`aceptacion_texto`), en la nota del lead y en `pago_url`. Si D1 falló no hay enlace: la aceptación, la nota del lead y Telegram lo dicen.
- El monto es el `aporte` que calculó el formulario; el navegador no lo manda. Es por persona: quien viene acompañado no paga por los demás, cada uno se postula.
- Quien llega en menos de 48 horas no espera las 12 de la aceptación (`aceptacionHasta(ahora, llegada)`): sale de una vez, de día.
- Recordatorio: el sitio manda `recordatorio_hasta` (8:00 a. m. de Colombia, tres días antes de llegar; no se manda si la aceptación tendría menos de un día), su asunto y su texto. El flujo espera, consulta `pago_estado_url` y solo lo envía si responde `pending`. Nada se cancela solo.
- El webhook de Bold reconoce `voluntariado-<UUID>` y lo pasa a `src/lib/voluntariado-pago-bold.ts`: marca el intento y la postulación, Telegram, constancia por Resend (`kind: 'voluntariadoPago'`), y por la rama `voluntariado-pago` del flujo «Voluntariado del sitio» la persona pasa a Cliente con el pago como nota. **No se crean tareas** (Jaime, 31-dic): los avisos al equipo van por Telegram. Un segundo intento aprobado de la misma postulación se avisa para revisión (el dinero entró dos veces). Retorno de Bold: `/pago/voluntariado/resultado`.
- **Víspera de la llegada** (8:00 a. m. del día anterior; `visperaHasta`, no sale si la aceptación tiene menos de 12 horas): el sitio manda `vispera_hasta` y dos textos, y el flujo consulta `GET /api/voluntariado-pago?t=` y manda uno solo: bienvenida si `paid`, último aviso si `pending` (quien llega sin pagar depende de la disponibilidad). Nada si la ficha está en Perdido o el sitio no responde. Sin avisos al equipo.
- **Postulación reemplazada**: al guardar una postulación, las anteriores sin pagar de la misma persona (mismo correo y mismo nombre, con salida futura) quedan en `pago_estado = 'replaced'`: su enlace responde `closed`, no cobra y el flujo no les escribe.
- Si cambian las fechas, el enlace sigue cobrando el monto original: hoy lo resuelve el equipo (nueva postulación o ajuste a mano).

### Solicitudes de cambio → Opsroom

`POST /api/change-requests` guarda en D1, avisa por Telegram y crea una tarea en Opsroom Varsana por el webhook del flujo «Solicitudes de cambio del sitio» (`OPSROOM_SOLICITUDES_URL` + header `x-flujo-clave` = secret `OPSROOM_SOLICITUDES_CLAVE`). Ambos avisos van con `Promise.allSettled`: ninguno bloquea la respuesta. La tarea llega a Trabajo con título `VC-… · …` y el detalle en el cuerpo (`buildOpsroomTask`).

### Variables de entorno

```bash
BOLD_API_KEY            # Bold public key (secret)
BOLD_SECRET_KEY         # Bold secret key (secret, para HMAC)
BOLD_ENVIRONMENT        # production (default) o test explícito; no inferir de ENVIRONMENT
PUBLIC_SITE_URL         # Sin uso en el código; el dominio público fijo es https://varsana.com (checkout.ts)
RESEND_API_KEY          # Resend para emails transaccionales (secret)
RESEND_FROM_EMAIL       # Email remitente
TELEGRAM_BOT_TOKEN      # Notificaciones admin (secret)
TELEGRAM_CHAT_ID        # Chat destino Telegram (secret)
OPSROOM_SOLICITUDES_URL   # Webhook del flujo de solicitudes en Opsroom (var en wrangler.jsonc)
OPSROOM_SOLICITUDES_CLAVE # Clave x-flujo-clave de ese webhook (secret)
OPSROOM_VENTAS_URL        # Webhook del flujo de ventas Bold en Opsroom (var en wrangler.jsonc)
OPSROOM_VENTAS_CLAVE      # Clave x-flujo-clave de ese webhook (secret)
OPSROOM_CONTACTOS_URL     # Webhook del flujo «Contactos del sitio» (var en wrangler.jsonc)
OPSROOM_CONTACTOS_CLAVE   # Clave x-flujo-clave de ese webhook (secret)
OPSROOM_VOLUNTARIADO_URL  # Webhook del flujo «Voluntariado del sitio» (var en wrangler.jsonc)
OPSROOM_VOLUNTARIADO_CLAVE # Clave x-flujo-clave de ese webhook (secret)
PUBLIC_HERMES_WS_URL      # Chat web: wss://…/e/varsana/chatweb (var en wrangler.jsonc)
IMAGES_UPLOAD_TOKEN     # Token Bearer para POST /api/images (secret; sin él la subida queda deshabilitada)
OPSROOM_APORTES_URL       # Webhook del flujo «Aportes del sitio» (var en wrangler.jsonc)
OPSROOM_APORTES_CLAVE     # Clave x-flujo-clave de ese webhook (secret)
```

Pruebas: `npm test` (todas las suites de `scripts/test-*.ts`).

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

La API pública de solo lectura está descrita con estándares abiertos, y todo sale de una sola lista, `FUENTES` en `src/lib/api-publica.ts`:

- `/openapi.json` — descripción OpenAPI 3.1 de cada ruta (`/api/events`, `/api/pasadias`, `/api/voluntariado`, `/api/hospedaje`, `/api/restaurante`, `/api/experimentos`).
- `/.well-known/api-catalog` — catálogo de APIs (RFC 9727, Linkset) que apunta a esa descripción; las páginas lo anuncian con la cabecera `Link: …; rel="api-catalog"`.
- `/llms.txt` — índice en texto para modelos.
- `public/robots.txt` permite esas rutas y mantiene cerrado el resto de `/api/`; el middleware les pone límite por IP (`API_LIMITER`, 60/min), `X-Robots-Tag: noindex` y cuenta en Umami (evento `lectura-agente`) las lecturas de agentes de fuera.

La leen por el mismo canal los agentes de fuera y el paquete «Sitio web» (`sitio-web`) de Opsroom71 Varsana (Ananda, con `sitio_consultar`). Una fuente nueva = su ruta JSON + su entrada en `FUENTES`; `scripts/test-api-publica.ts` exige que la respuesta cumpla el esquema declarado y que `robots.txt` la permita. El `id` de una fuente es el nombre con el que los agentes la piden: no se cambia.

El formato anterior (`/.well-known/opsroom.json`, propio de Opsroom71) se retiró el 26-dic-2026: `sitio-web` 0.5.0 lee el catálogo estándar. No se vuelve a publicar.

Respaldo mientras tanto: la nota generada «Eventos y temazcales» del vault del espacio. Tras publicar o cambiar un evento, regenerar con `npx tsx scripts/export-agent-knowledge.ts --notas > notas.json`, copiarlo a `/root/vs-op/notas.json` en `vpskynet` y correr `python3 /root/vs-op/actualizar-notas.py` (solo cambia las notas que difieren).

### Agregar un evento nuevo

1. Crear `src/content/events/<slug>.mdoc` con frontmatter y contenido markdown
2. Tests + lint + build; commit y push a `main` (Cloudflare Git Integration)
3. El agente lo detecta automáticamente en la próxima consulta

### Pagos y publicación

Leer `docs/bold-payments.md`. Sólo el webhook autenticado con referencia/importe/moneda válidos muta estados de pago. El navegador sólo consulta. No existe una tercera llave de webhook. `test` sólo en un Worker con D1/notificaciones separados. **Nunca `npm run deploy` ni `wrangler deploy` manual**: publicar por commit + push `main` y verificar `https://varsana-co.iaforchange.workers.dev`.
