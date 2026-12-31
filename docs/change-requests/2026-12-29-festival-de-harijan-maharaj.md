# Festival de Harijan Maharaj — 16 y 17 de enero de 2027

Evento cargado a partir del mensaje del equipo entregado por Jaime y de la última foto descargada de WhatsApp. El mensaje original es material de origen, no el copy publicado.

## Datos confirmados

- Fechas: sábado 16 y domingo 17 de enero de 2027 (`event_start` / `event_end`). El mensaje no trae horarios: no se publican.
- Cupo máximo: 100 personas (confirmado por Jaime el 29-dic; el mensaje no lo traía).
- Aporte por persona y por día: ashram de madres o de devotos $35.000 COP; cabaña $65.000 COP.
- Modelo de tarifas (corrección de Jaime, 29-dic: las cuatro entradas «un día / dos días» confundían): dos entradas por día, `Ashram · por día` 35000 y `Cabaña · por día` 65000. No hay descuento por dos días (el doble exacto), así que la cantidad es personas × días. Traducción de etiquetas en `src/i18n/price-labels.ts`.
- El cupo de 100 se cuenta ahora en entradas (persona-día), no en personas: 100 entradas equivalen a 50 personas los dos días. Jaime lo subió a 200 entradas el 30-dic (100 personas los dos días); no había reservas ni fila de inventario en D1, así que basta el cambio en el contenido.
- Incluye: hospedaje, prasadam, parqueadero, conferencias y seminarios, ceremonias de purificación, programas espirituales, actividades culturales y concierto de mantras.
- Visibilidad (instrucción de Jaime, 29-dic): convocatoria para devotos, no para el público general. `destacado: false` y `listado: false` (campo nuevo de eventos): no aparece en el carrusel, en «Próximos eventos», en `/events`, en Experiencias, en el sitemap ni en las listas de la API ni en el conocimiento del agente; la ficha lleva `noindex` y un aviso «Encuentro para devotos». Se llega por enlace directo; `/api/events?slug=` sigue respondiendo.
- Reserva y pago únicamente por el checkout Bold de la página.
- Copy: sin mayúsculas promocionales ni repeticiones; «verdadero Santo Sanador» se reescribió sin atribuir sanación; se conservó el tono devocional.

## Foto de portada

- Original: `WhatsApp Image 2026-12-28 at 8.07.44 PM.jpeg`, 832 × 1248 JPEG, 270.676 bytes.
- SHA-256 original: `05469b6300faf75b84c5e8bb3800503aac6c8969f7266b643654be09af0de013`.
- Publicada: `public/images/eventos/festival-de-harijan-maharaj-20270116.webp`, 832 × 1248, 127.734 bytes.
- SHA-256 WebP: `08a1cc7bc84c01af023a1bead50dc8fec8b99dd92a4e5c49da5d7872d4612586`.
- Conversión: EXIF transpose + RGB + WebP q=85, sin redimensionar ni recortar. Vista nocturna de la fuente y el samadhi iluminados; sin texto superpuesto.

## Contenido

- Español: `src/content/events/festival-de-harijan-maharaj.mdoc`.
- Inglés: `src/content/events/en/festival-de-harijan-maharaj.mdoc`.
- Slug base (pago y enlaces): `festival-de-harijan-maharaj`.
