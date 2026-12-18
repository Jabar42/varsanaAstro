# Exhala: el arte de soltar — 26 de diciembre de 2026

Evento cargado a partir del mensaje entregado por Jaime y de la foto que envió por Telegram. El mensaje original es material de origen, no el copy publicado: los datos confirmados se limpiaron antes de ir al sitio.

## Datos confirmados

- Fecha: sábado 26 de diciembre de 2026.
- Horario: el mensaje traía dos horarios contradictorios (8:00 a. m.–6:00 p. m. en el encabezado y llegada 8:30 a. m. / cierre 4:00 p. m. al final). Jaime confirmó **llegada 8:30 a. m., cierre 4:00 p. m.**
- Cupo máximo: 40 personas (confirmado por Jaime).
- General: $350.000 COP por persona.
- Pareja: $550.000 COP por dos personas = $275.000 cada una; se modela como tarifa `Pareja`, `amount: 275000`, `min_quantity: 2`.
- Incluye: clase de Yoga Inbound; lectura de oráculo y escritura (introspección y reflexión); almuerzo saludable vegetariano; ceremonia de fuego (cierre de ciclos); sesión vibracional con cantos de mantras de liberación; relajación con yoga nidra.
- El pago y la reserva son únicamente por el checkout Bold de la página. Se excluyeron la llave Bre-B, el WhatsApp, el envío de comprobantes y la captación de nombre, correo, cédula, celular, dirección y ciudad por chat.

## Ajustes editoriales

- «sidra yoga» → «yoga nidra» (error de tipeo evidente).
- «Medicina vibracional» → «sesión vibracional»: se evita una formulación que suena a promesa médica.
- Se quitaron emojis, repeticiones y mayúsculas promocionales.

## Foto de portada

- Primera imagen recibida (896 × 1120, sin EXIF, aspecto de imagen generada o de banco) **descartada** por decisión de Jaime; el sitio no usa fotos de banco (auditoría del 9-dic).
- Foto usada: grupo caminando por un sendero de bosque de niebla, recibida por Telegram.
- Original: 1200 × 1600 JPEG, 732.330 bytes, SHA-256 `6c5c97f07fe127baa468a89f79541ac600a5205a67c859649f73b4a12ef66883`.
- Publicado: `public/images/eventos/exhala-el-arte-de-soltar-20261226.webp`, 1200 × 1600, 306.500 bytes, SHA-256 `56f4941db1ffd7de2fb935200f92bacbcce84ac65b9fe6d261dcdc668b6cfaff`.
- Conversión: autorrotación EXIF (sin recortes) + RGB + filtro de mediana 3 px + WebP q=45. El follaje denso no baja de ~430 KB a q=45 sin filtrar; con la mediana la diferencia no es visible a 1:1 en la zona de las personas. El presupuesto de 150 KB de tarjetas no aplica a esta portada; la prueba fija < 350 KB.

## Contenido y versiones

- Español: `src/content/events/exhala-el-arte-de-soltar.mdoc`.
- Inglés: `src/content/events/en/exhala-el-arte-de-soltar.mdoc`.
- Slug base (pago y enlaces): `exhala-el-arte-de-soltar`.
- Pruebas: `scripts/test-event-publication.ts` (fecha, 40 cupos, tarifas, foto, horario 8:30–4:00, sin pagos manuales ni emojis) y `scripts/test-bold-checkout-d1.ts` (General/Pareja × 1 y 2 → $350.000 / $550.000).
