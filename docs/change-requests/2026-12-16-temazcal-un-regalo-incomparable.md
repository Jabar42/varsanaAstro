# Temazcal: un regalo incomparable — 20 de diciembre de 2026

Evento cargado a partir del mensaje entregado por Jaime y de la foto adjunta en la conversación. El mensaje original es material de origen, no el copy publicado: los datos confirmados se limpiaron antes de ir al sitio.

## Datos confirmados

- Fecha: domingo 20 de diciembre de 2026; llegada 8:00 a. m., cierre 6:00 p. m.
- Cupo máximo: 20 personas (confirmado por Jaime).
- General: $230.000 COP por persona.
- Pareja: $400.000 COP por pareja = dos personas a $200.000; se modela como tarifa `Pareja`, `amount: 200000`, `min_quantity: 2`.
- Programa: 9:00 yoga; 10:30 recorrido cultural; 11:30 temazcal; 2:30 almuerzo saludable; 3:30 cierre.
- Incluye exfoliación de la casa y parqueadero.
- El pago y la reserva son únicamente por el checkout Bold de la página. Se excluyeron llaves Bre-B, teléfono, envío de comprobantes y captación de datos por chat.

## Foto de portada

- Original recibido por Telegram: 1280 × 720 JPEG, 122,204 bytes.
- SHA-256 original: `f109bcd48bf505038d171b770765fc8bd3438e98640e00eefb70fccb7cc4c2af`.
- Archivo publicado: `public/images/eventos/temazcal-un-regalo-incomparable-20261220.webp`, 81,060 bytes.
- SHA-256 WebP: `3daa28b32b1efd12d147325bcc5181b582c6c0e119526d9b9c70906e7c70b3e3`.
- Conversión: autorrotación EXIF (sin recortes) + RGB + WebP q=85. La página recorta el encuadre en el arco 4:5; la foto original es de yoga en exterior, no de la ceremonia de temazcal.

## Contenido y versiones

- Español: `src/content/events/temazcal-un-regalo-incomparable.mdoc`.
- Inglés: `src/content/events/en/temazcal-un-regalo-incomparable.mdoc`.
- Slug base (pago y enlaces): `temazcal-un-regalo-incomparable`.
- Hasta el commit de publicación, la referencia de producción es `https://varsana.com/events/temazcal-un-regalo-incomparable`.

## Reglas de publicación

Se actualizaron `.agents/publish-new-event/SKILL.md` y su guía de pasos para que los mensajes crudos del equipo sean insumo y no copy final. Se añadió `scripts/test-event-publication.ts` para detectar emojis, payouts manuales y validar fechas, cupos, tamaño de foto y tarifas del evento y de los eventos vigentes; la suite Bold incluye el nuevo slug en la comprobación de la tarifa Pareja. `BoldPaymentButton` ya no deriva el fallo de pago al WhatsApp en ES/EN.
