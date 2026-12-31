# Bold: pagos, credenciales y ambientes

## Contrato vigente

Varsana usa **Botón de pagos personalizado (Embedded Checkout)**, no API Datáfono ni API Pagos en Línea. Runtime: Astro SSR en Cloudflare Workers; órdenes e inventario en D1 (`varsana-db`). Dominio público: `https://varsana.com` (el mismo Worker responde también en `https://varsana-co.iaforchange.workers.dev`). El retorno de Bold (`redirectionUrl`) es `https://varsana.com/pago/exito`.

1. `POST /api/checkout` calcula el importe desde contenido, exige ambas llaves antes de reservar cupos, crea una referencia opaca (`event-<UUID>` / `pasadia-<UUID>`, menos de 60 caracteres), y crea reserva + orden `pending` en un único batch transaccional D1. Sin cupos no crea orden; un fallo de INSERT revierte también la reserva.
2. El servidor firma `SHA256(orderId + amount + currency + BOLD_SECRET_KEY)`; el navegador recibe la firma y la llave de identidad pública, nunca la secreta.
3. `BoldPaymentButton.tsx` abre `https://checkout.bold.co/library/boldPaymentButton.js` con `new BoldCheckout(...)` y `renderMode: embedded`.
4. **Sólo el webhook autenticado confirma o rechaza el pago.** Valida firma, referencia, importe y moneda contra D1 antes de efectuar una transición. Un parámetro de URL o un JSON enviado desde el navegador no es evidencia de pago.
5. `POST /api/verify-payment` se conserva por compatibilidad como consulta de sólo lectura (`{boldOrderId}`); ignora `boldTxStatus`, no modifica órdenes/cupos ni envía notificaciones. `GET /api/order-status?bold-order-id=...` también es sólo lectura. Ambas respuestas evitan caché.
6. `/pago/exito` muestra el estado almacenado en D1 y consulta hasta diez minutos si sigue pendiente. El componente de pago también consulta D1 antes de mostrar éxito o ejecutar `onSuccess`.
7. **Órdenes abandonadas.** Quien abre el checkout y no paga no genera webhook. Una orden `pending` con más de `PENDING_ORDER_TTL_MINUTES` (120, `src/lib/db-d1.ts`) pasa a `expired` y devuelve sus cupos **dentro del mismo batch** del siguiente checkout de esa fecha (contenido + día), con un único corte de tiempo para las dos sentencias. Un `SALE_APPROVED` posterior a la expiración va a revisión manual; un `SALE_REJECTED` se acepta sin tocar nada.
8. **Teléfono** del comprador: el checkout lo guarda en `orders.customer_phone` (indicativo + número, solo dígitos; migración `0003`).

## Aportes voluntarios (`/donar`)

Mismo botón, mismas llaves y mismo webhook, con otra tabla. `POST /api/aportes` valida el monto que eligió la persona (entero entre $1.000 y $5.000.000), guarda el aporte `pending` en `donations` con referencia `aporte-<UUID>` y firma ese monto. El webhook reconoce la referencia y delega en `src/lib/aporte-pago.ts`, con las mismas reglas de autoridad: firma, referencia, importe y moneda contra D1.

- No hay cupos: un `SALE_APPROVED` posterior a un rechazo se acepta (la persona reintentó en la misma ventana de Bold). Un aporte `paid` nunca se degrada.
- Monto o moneda distintos a lo guardado: 409 y revisión manual, avisada una sola vez (Telegram + tarea por el flujo de ventas).
- Aprobado: Telegram «Nuevo aporte», agradecimiento por correo (clave de idempotencia por fila), nota en el CRM por el flujo «Aportes del sitio» y evento `aporte-recibido` en Umami.
- Los aportes `pending` abandonados no expiran: no retienen nada.
- `/donar/gracias` muestra el estado de D1 y consulta `GET /api/aportes?ref=` mientras siga pendiente.

## Aporte de manutención del voluntariado (`/pago/voluntariado`)

Mismo botón, mismas llaves y mismo webhook, con otra tabla. La persona llega con el enlace de su aceptación (`?t=<pago_token>`). `POST /api/voluntariado-pago` no recibe monto: toma el `aporte` guardado en `volunteer_applications`, abre un intento `pending` en `volunteer_payments` con referencia `voluntariado-<UUID>` y firma ese monto. El webhook reconoce la referencia y delega en `src/lib/voluntariado-pago-bold.ts`, con las mismas reglas de autoridad: firma, referencia, importe y moneda contra D1.

- Regla de negocio: el cupo solo se asegura con el pago del 100 % antes de llegar. Se puede pagar hasta el día de salida; después el enlace responde `closed`.
- No hay cupos contados: un `SALE_APPROVED` posterior a un rechazo del mismo intento se acepta. Cada clic en «Pagar» abre un intento nuevo.
- Una postulación se paga una sola vez: el primer intento aprobado la marca `paid`. Un segundo intento aprobado es dinero que entró dos veces: revisión manual (Telegram + tarea por el flujo de ventas), sin segunda constancia.
- Monto o moneda distintos a lo guardado: 409 y revisión manual, avisada una sola vez.
- Aprobado: Telegram «Voluntariado pagado», constancia por correo (idempotente por postulación), y por el flujo «Ventas del sitio (Bold)» la persona pasa a Cliente con la tarea de preparar su llegada; evento `voluntariado-pagado` en Umami.
- `GET /api/voluntariado-pago?t=` (`paid` | `pending` | `closed` | `not_found`) lo consulta el flujo «Voluntariado del sitio» antes del recordatorio de pago. `/pago/voluntariado/resultado` muestra el estado de D1 y consulta `?ref=` mientras siga pendiente.

## Defensas y validación del checkout (dic-2026)

- Solo desde el sitio (`Origin`), `Content-Type: application/json` y límite `CHECKOUT_LIMITER` (10/min por IP): cada orden pendiente retiene cupos 2 h.
- Máximo `MAX_PER_ORDER` = 10 cupos por orden. Pasadías: desde mañana en hora de Colombia hasta 365 días. Eventos: no pasados; tarifas con `deadline` vencido → `presale_ended`.
- Errores con `code` (ver comentario en `checkout.ts`) que `BoldPaymentButton` traduce; `insufficient_stock` trae `available`. El error no borra el formulario.

## Avisos a los demás sistemas

| Momento | Telegram | Correo al cliente | Opsroom Varsana | Umami |
|---|---|---|---|---|
| Checkout abierto | — | — | — | evento `checkout` (tipo, contenido, monto) |
| `SALE_APPROVED` aplicado | «Nueva reserva» | confirmación ES/EN | tarea «Venta Bold · …» + comprador como lead `CLIENTE` (`WEB`) si su correo no existe | evento `pago-aprobado` en `/pago/exito` (una vez por orden) |
| Revisión manual (monto/moneda distintos, aprobado tras rechazo o tras expirar, estado inesperado, carrera) | «Pago Bold para revisar a mano» | — | tarea «Revisar pago Bold · motivo» | — |

- Opsroom entra por el webhook del flujo «Ventas del sitio (Bold)» (`OPSROOM_VENTAS_URL`, secret `OPSROOM_VENTAS_CLAVE`, header `x-flujo-clave`), con `src/lib/opsroom.ts`. Nunca lanza ni bloquea la respuesta a Bold más de 5 s.
- La revisión manual se avisa **una sola vez por orden**: Bold reintenta mientras respondemos 409 y la marca `bold_tx_status = 'review'` evita repetir. No cambia `status` ni inventario.
- `/pago/exito` muestra `expired` como pago no completado.

## Variables

- `BOLD_API_KEY`: **llave de identidad de Botón de pagos**. Es pública, aunque se almacena como secret en Cloudflare.
- `BOLD_SECRET_KEY`: llave secreta del mismo comercio/producto/ambiente. Sólo backend. Se necesita también en pruebas para el hash del checkout.
- `BOLD_ENVIRONMENT`: `production` o `test`, exactamente. Ausente equivale a `production`; un valor diferente falla de forma cerrada. El despliegue canónico declara `production` en `wrangler.jsonc`.
- `ENVIRONMENT=staging` **no determina el ambiente de Bold**. No deducirlo del nombre del Worker, del prefijo de una llave ni de parámetros del cliente.
- **No existe una tercera `BOLD_WEBHOOK_SECRET`** en este contrato.

### Producción

El webhook verifica `x-bold-signature` hexadecimal mediante `HMAC-SHA256(Base64(cuerpo UTF-8 original), BOLD_SECRET_KEY)` con comparación de tiempo constante. Si falta la llave, no se acepta ninguna notificación. No registrar cuerpos completos, firmas ni llaves en logs.

### Pruebas

Únicamente con `BOLD_ENVIRONMENT=test`, el HMAC del webhook utiliza la **clave vacía documentada por Bold**. Esto NO significa dejar vacía `BOLD_SECRET_KEY`: el checkout sigue requiriendo la llave secreta de pruebas.

La firma de pruebas no autentica pagos reales: ejecutar este modo sólo en un Worker separado con base D1 y notificaciones aisladas. **Nunca cambiar el Worker canónico a test para probar.** Bold no manda automáticamente los webhooks simulados: después de una compra simulada se usa **Probar el webhook** en el comprobante. Las referencias de pruebas de la API expiran a las 12 horas.

## Cambio de cuenta o rotación de llaves

1. En la cuenta del comercio correcto: Integraciones → Llaves de integración → **Botón de pagos**. Confirmar ambiente y habilitación de las llaves. Resolver cualquier activación/certificación que indique el panel; no confundir requisitos de API Pagos en Línea con este botón.
2. Cambiar **el par de llaves junto**, de forma segura en Cloudflare; nunca pegarlas en Telegram, comandos con valores, logs o git. Usar el panel o carga en lote desde archivo privado fuera del repo. La actualización de secretos no sustituye el pipeline del código.
3. En esa misma cuenta: Integraciones → Webhooks → registrar `https://varsana.com/api/webhook/bold` (la URL del Worker `https://varsana-co.iaforchange.workers.dev/api/webhook/bold` también funciona: es el mismo código y la misma D1).
4. Validar en un ambiente separado: aprobado, rechazado, duplicados, monto/moneda incorrectos, firma incorrecta y retorno a la tienda sin confirmación falsa. En producción, verificar el flujo real con autorización del titular; una prueba local o un HTTP 200 no certifica la cuenta.
5. Consultar la orden y el webhook real antes de afirmar que la nueva cuenta cobra correctamente. No invalidar las llaves anteriores hasta prever las notificaciones de pagos en curso: una rotación puede hacer que sus firmas dejen de validarse.

## Integridad e idempotencia

- Tarifas por volumen: el servidor ignora importes del cliente y agrupa cantidades antes de aplicar `min_quantity`. Con una única etiqueta base, las escalas superiores (p. ej. General/Pareja de temazcal) son alias de volumen; varias etiquetas base conservan categorías independientes (Adulto/Niño o Preventa/General/Pareja del retiro). Cantidades, mínimos, precios y totales deben ser enteros seguros positivos.

- Correlacionar con `data.metadata.reference`; `subject` identifica el pago en Bold y no debe usarse como referencia de una reserva.
- Importe numérico finito y moneda deben coincidir exactamente con la orden. Una discrepancia no autoriza escrituras ni avisos de venta.
- Aplicar cambios de estado condicionales en D1, no una secuencia insegura de leer y luego actualizar sin condición.
- Un duplicado no debe reenviar confirmaciones ni liberar cupos por segunda vez. Una orden pagada no se degrada por un rechazo tardío.
- Un aprobado posterior a una orden ya rechazada requiere revisión: sus cupos pudieron liberarse y venderse a otra persona. No confirmar automáticamente sin una política de recuperación de inventario.
- Los eventos de anulación no implementan automáticamente reembolsos de reservas; revisar manualmente. La entrega duradera/reintentable de notificaciones no es una garantía de este flujo: verificar logs si una confirmación no llega.

## Notificaciones runtime

Email y Telegram leen `cloudflare:workers.env` por llamada, no `import.meta.env` de compilación. Email exige `RESEND_API_KEY` y `RESEND_FROM_EMAIL` válidos, sin fallback a remitente de sandbox. Telegram conserva no-op sin configuración y no propaga fallos. Ambos tienen tiempo de espera acotado (email 10 s, Telegram 5 s), aborto y logs genéricos sin tokens ni datos de proveedor; los datos dinámicos de mensajes HTML se escapan. La clave de idempotencia de Resend se mantiene por orden. El timeout no demuestra que el proveedor no haya aceptado ya un envío.

## Archivos y comprobaciones

- `src/pages/api/checkout.ts`
- `src/pages/api/webhook/bold.ts`
- `src/pages/api/verify-payment.ts` y `order-status.ts`
- `src/components/BoldPaymentButton.tsx`
- `src/pages/pago/exito.astro`
- Pruebas: `scripts/test-bold*.ts`; ejecutar el comando `npm run test:bold` del repo.
- Ejecutar además `npm run lint`, `npm run build` y `git diff --check`.

**Publicación de código exclusivamente por commit y push a `main`**. Cloudflare Git Integration realiza el despliegue; verificar después el Worker canónico. Nunca `npm run deploy` ni `wrangler deploy` manual.

## Fuentes oficiales

- [Llaves](https://developers.bold.co/pagos-en-linea/llaves-de-integracion)
- [Botón personalizado](https://developers.bold.co/pagos-en-linea/boton-de-pagos/integracion-manual/integracion-personalizada)
- [Webhook](https://developers.bold.co/webhook)
- [Pruebas](https://developers.bold.co/pagos-en-linea/boton-de-pagos/ambiente-pruebas)

Los planes y la transcripción `docs/bold-api-docs.md` son históricos; no prevalecen sobre este contrato ni sobre el código probado.
