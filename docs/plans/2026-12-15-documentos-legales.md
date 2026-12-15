# Documentos públicos iniciales de Varsana

## Alcance autorizado

Jaime autorizó redactar y publicar las políticas para revisión posterior de un abogado. No equivale a certificación jurídica. Recuperar las rutas históricas sin copiar métodos bancarios antiguos ni exoneraciones generales.

## Entregables

- Política de pagos y reservas: `/politica-de-pagos-y-reservaciones`.
- Privacidad: `/politica-de-privacidad`.
- Términos: `/terminos-y-condiciones`.
- Visita: `/normas-de-visita`.
- Información al visitante sobre autorizaciones: `/autorizaciones` (leerla no recoge consentimiento).
- Contenido completo ES/EN y versión fechada. Los avisos de revisión y checklists del abogado son material privado, nunca contenido público. Sin indexación mientras se revisan; enlazados desde footer e índice HTML.
- Enlaces contextuales antes de compra y en contacto/voluntariado/hospedaje; no fingir aceptación o captura de consentimientos no implementadas.
- Eliminar contradicciones de cancelaciones publicadas. No cambiar mascotas/horarios vigentes para imitar el WordPress antiguo.

## Fuentes y límites

- WordPress antiguo: wp_posts 673, publicado y seleccionado como términos de WooCommerce. Privacidad histórica: ID 3. No se modificó servidor.
- Contrato de pagos real: docs/bold-payments.md. Solo eventos/pasadías tienen checkout Bold; hospedaje/voluntariado requieren gestión por equipo.
- La identidad jurídica histórica es contradictoria (IGLESIA VAISNAVA / SPICK). Razón social y NIT actuales pendientes de comprobación: no inventar.
- Propuesta aceptada para publicación: saldo comercial de 90 días en lugar de 15, anticipación 3 días hasta 10 personas / 15 días para más de 10. Sujeto a derechos irrenunciables; sin aplicación retroactiva de restricciones.
- Los reembolsos y cambios requieren gestión del equipo; la publicación no implementa automáticamente esos procesos.

## Implementación y verificación

1. Contenido tipado independiente y renderer Astro compartido, cinco rutas explícitas (sin fallback que convierta 404 en 200).
2. Integración de navegación, avisos contextuales y coherencia de FAQ.
3. Tests de paridad, rutas, contenido mínimo, ausencia de consentimiento tácito y contradicciones; suite completa, lint, lint:design, build y diff --check.
4. Revisiones independientes de especificación y calidad; navegador local y producción, escritorio/móvil ES/EN, enlaces exactos y estado del checkout sin generar compras.
5. Commit + push main, verificar SHA remoto y contenido de todas las rutas públicas; nunca deploy manual.
