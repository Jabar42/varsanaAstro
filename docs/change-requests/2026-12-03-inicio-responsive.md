# Corrección visual y táctil de inicio — 2026-12-03

Rama: `redesign/el-umbral`. Base `2a9f547`. No publicar en main ni modificar D1/R2.

## Problemas reproducidos

- Foto del grupo: fuente original aprobada 6000×4000, pero archivo web 1200×800 mostrado a 1325×883 en una pantalla de 1440 px y aún mayor a 1920. La composición ocupaba demasiada altura.
- Descubre Varsana: fuentes verticales 400×600 mostradas en tablet como tiras de 118×384; se cortaban sujetos y la etiqueta Alimentación. En escritorio eran 208×544. El hover flex deformaba el encuadre y sólo dos tarjetas eran visibles inicialmente en móvil.
- Hero móvil: swipe reconocido únicamente por desplazamiento X, por lo que un scroll diagonal podía cambiar de slide. Sin touchcancel ni bloqueo del eje vertical; pausas de foco/hover/touch se pisaban; enlaces de slides ocultos seguían siendo enfocables. El mínimo de 32rem y el anuncio superior dejaban controles fuera del viewport corto.

## Solución

- Foto auténtica, sin IA ni recorte: WebP 640/960/1200/1600 desde el original aprobado, calidad 84, `srcset` y `sizes` ajustados a la presentación. Copia fallback 1200 conservada. Presupuestos por función, no el mismo límite para logos y fotografías. Hashes y dimensiones en el manifiesto de la solicitud.
- Cierre acotado a 72rem, foto/texto 7:5 en escritorio; apilado en móvil. Imagen en proporción natural y texto aparte, sin tapar rostros. No se alteraron textos, foto elegida ni WhatsApp aprobado.
- Descubre: mismas cinco fotos, caja visual 2:3, cuadrícula de 2/3/5 columnas según ancho, dimensiones intrínsecas, etiquetas fuera de las imágenes y sin expansión flex. Separación suficiente para que la cúpula de la sección siguiente no cubra los nombres.
- Hero: gesto con eje bloqueado y un dedo, descarte de multitouch/cancelación, scroll vertical nativo, pausas independientes, `inert` para slides inactivos y limpieza completa al navegar. Altura calculada desde el offset real de anuncio/header; controles y CTA separados en móvil y landscape. Arco y órbitas de escritorio conservados.

## Evidencia

- RED responsive: 5 tests fallaron antes de implementar. GREEN responsive/contenido: 12 tests pasaron.
- Controlador hero ejercitado desde el script real del componente mediante Node VM, sin duplicar su implementación: 7 regresiones (scroll diagonal, swipe horizontal, cancelación, foco, reduced motion, inert, temporizador y limpieza).
- Suite completa: 165 pasan, 0 fallan. Lint, contraste de diseño y build: exit 0. Se atendió el aviso Tailwind sobre `flex-shrink` usando el shorthand.
- El verificador principal repitió las pruebas sobre `npm run preview`, es decir el build real de producción local, no sólo el código del servidor de desarrollo.
- Hero móvil con movimiento normal y gestos CDP reales: 320×568, 360×740, 390×844, 768×1024 y 844×390. Los cuatro slides mantienen CTA y controles dentro de pantalla e hit-testables. Scroll vertical no cambia el slide, swipe horizontal sí; autoplay real, pausa de foco, rotación y retorno por ClientRouter comprobados.
- Foto, Descubre y logos: 14 casos ES/EN en anchos 320, 360, 390, 768, 1024, 1440 y 1920. Sin overflow; proporciones correctas, fuente elegida con densidad suficiente, etiquetas completas y fuera de la cúpula. Controles y gestos del carrusel de logos comprobados.
- Capturas reales revisadas en móvil, tablet y escritorio. Las imágenes R2 locales se leen del worker canónico mediante proxy de prueba de sólo lectura y bytes reales; no hay respuestas inventadas ni escrituras de producción.

Los pendientes legales y de destinos del footer de VC-261129-01 siguen abiertos; esta corrección no los da por resueltos.
