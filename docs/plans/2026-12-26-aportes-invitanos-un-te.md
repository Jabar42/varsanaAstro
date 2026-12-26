# Aportes voluntarios: «Invítanos un té»

Plan del 26-dic-2026. Nada está construido.

## Punto de partida

- El botón principal de `/donar` sale en producción con `href="#"`.
- `PUBLIC_DONATION_URL` (`wrangler.jsonc`) apunta a `https://donar.varsana.com`, que no tiene DNS, y la variable no llega a la página en la construcción.
- No hay tabla, flujo, correo ni medición de aportes.

## Decisiones de Jaime

1. **Té más escalera:** «Invítanos un té» de $4.000 es el primer escalón de una escalera corta de montos, con campo de monto libre.
2. **Se dice «aporte»,** no «donación», mientras no esté clara la figura jurídica. No se promete certificado ni se dice «deducible».
3. **Pago recurrente: fuera de este plan.**

## Etapa 1: que se pueda aportar

1. Formulario en `/donar` (ES y EN): entre tres y cinco montos empezando por el té, monto libre, nombre y correo. Textos en tono de invitación.
2. Tabla `donations` en D1 (migración nueva) y ruta de checkout propia. No reutiliza `orders`, que exige cupo y fecha.
3. Cobro con Bold. El webhook existente (`/api/webhook/bold`) confirma el pago; la orden se distingue por su prefijo.
4. Página de gracias, correo de agradecimiento por Resend, aviso a Telegram, eventos en Umami.
5. Envío a Opsroom71 por un flujo «aportes»: persona, ficha y nota firmada; sin tarea salvo monto alto.
6. Párrafo sobre aportes en las políticas (`src/lib/legal-documents.ts`), para revisión del abogado.
7. Un aporte real de punta a punta antes de anunciarlo.

Hecho cuando: un aporte real queda en `donations`, la persona recibe el agradecimiento y su ficha aparece con la nota en Opsroom71.

## Etapa 2: que se repita

8. Invitación en el correo posterior a la visita, en `/pago/exito` y al pie de los artículos del blog.
9. Línea opcional de aporte en el checkout de reservas.

## Etapa 3: solo si hay uso

10. `GET /api/aportes` con clave, para que Opsroom71 los lea como lee las reservas.
11. Campaña con meta visible.

## Datos de Bold

- El botón admite monto abierto enviando el monto en 0 (`docs/bold-api-docs.md`).
- Enlaces de pago por API con monto abierto: `POST /online/link/v1`; aceptan COP y USD.
- Mínimo de $1.000 por transacción según el ejemplo de su documentación.
- Medios: tarjeta, PSE, Nequi, Botón Bancolombia, QR Bre-B.
- No documenta cobros sobre tarjeta guardada.

## Abierto

- Los escalones que siguen al té necesitan costos reales de Varsana (un plato de prasadam, un día de huerta). No se inventan. Si no llegan, se publica con el té, sus múltiplos y el monto libre.
- Comisión de Bold sobre montos pequeños: revisar en el panel antes de fijar el precio del té.
- Figura jurídica y régimen tributario de Varsana.
- Tarjetas del exterior: sin probar.
