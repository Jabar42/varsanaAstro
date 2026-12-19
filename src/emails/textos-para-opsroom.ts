/**
 * Textos en llano que el sitio le pasa a Opsroom para que los mande el flujo desde el buzón contacto@varsana.com
 * (complemento Correo): así quedan en el buzón con lo que responda la persona.
 *
 * - El acuse del formulario de contacto: el flujo lo manda solo si Ananda no pudo responder (respaldo).
 * - La aceptación del voluntariado: el flujo la manda 12 horas después de la postulación, salvo que la persona haya
 *   indicado algo de salud mental o psiquiátrico (eso lo revisa Ernesto).
 *
 * Los textos salen del sitio para que se escriban en un solo lugar y en los dos idiomas.
 */
import { acknowledgementCopy, type AcknowledgementLocale } from '@/src/emails/AcknowledgementEmail';
import { APORTE_TIERS, aportePorNoche } from '@/src/lib/volunteer';
import { es as volEs, en as volEn } from '@/src/i18n/dictionaries/voluntariadoPage';

const firma = (locale: AcknowledgementLocale) => `Varsana Eco Yoga ${locale === 'en' ? 'Village' : 'Aldea'}`;
const cop = (n: number) => '$' + n.toLocaleString('es-CO') + ' COP';

/** El acuse del formulario de contacto, en texto llano, con su asunto. */
export function acuseDeContactoEnTexto(nombre: string, locale: AcknowledgementLocale): { asunto: string; texto: string } {
  const c = acknowledgementCopy({ kind: 'contacto', locale, nombre });
  return {
    asunto: c.subject,
    texto: [`${locale === 'en' ? 'Hello' : 'Hola'} ${nombre},`, ...c.parrafos, firma(locale), c.pie].join('\n\n'),
  };
}

/** El asunto de la respuesta de Ananda al formulario de contacto. */
export const asuntoDeRespuesta = (locale: AcknowledgementLocale) =>
  locale === 'en' ? 'Re: your message to Varsana' : 'Re: tu mensaje a Varsana';

function fecha(iso: string, locale: AcknowledgementLocale): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

export interface AceptacionVoluntariado {
  nombre: string;
  locale: AcknowledgementLocale;
  llegada: string;
  salida: string;
  noches: number;
  aporteEstimado: number;
}

/**
 * La confirmación de que la postulación quedó aceptada. Solo dice lo que el sitio publica: /voluntariado (ingreso,
 * lo que incluye la estancia, el aporte, las recomendaciones de qué traer, la cabaña, el líder de voluntariado, el
 * trabajo remoto) y /hospedaje (cómo llegar). Las recomendaciones salen de la misma lista de la página.
 * Sin enlace de pago por ahora (Jaime, 19-dic): el aporte se nombra, no se cobra aquí.
 */
export function aceptacionDeVoluntariado(a: AceptacionVoluntariado): { asunto: string; texto: string } {
  const en = a.locale === 'en';
  const noches = `${a.noches} ${en ? (a.noches === 1 ? 'night' : 'nights') : (a.noches === 1 ? 'noche' : 'noches')}`;
  const porNoche = a.noches > 0 ? aportePorNoche(a.noches) : APORTE_TIERS[0].porNoche;
  const lista = (titulo: string, items: string[]) => [titulo, ...items.map((i) => `- ${i}`)].join('\n');
  if (en) {
    return {
      asunto: 'Your volunteer stay at Varsana is confirmed',
      texto: [
        `Hello ${a.nombre},`,
        `Welcome to the Varsana volunteer program! Your application has been accepted for your stay from ${fecha(a.llegada, 'en')} to ${fecha(a.salida, 'en')} (${noches}).`,
        lista('Your arrival:', [
          'Check-in is from 8:00 a.m. to 5:00 p.m. There is no reception at night, so please plan to arrive within those hours.',
          'We are 40 minutes from Bogotá, at Kilometer 28 on the road to Girardot (Granada, Cundinamarca), across from the Granada pedestrian bridge.',
          'By bus: from the Salitre or Sur terminals in Bogotá, take a bus towards Fusagasugá and ask the driver to drop you off at the Granada pedestrian bridge. Right there you will see our stone entrance.',
          'By car: the parking lot is before the pedestrian bridge; follow the sign to the unpaved road.',
        ]),
        lista('Your stay:', [
          `Your estimated maintenance contribution is ${cop(a.aporteEstimado)} (${cop(porNoche)} per night), as the form calculated. It supports food, lodging and materials.`,
          'It includes shared lodging in the volunteer cabin (separate areas for men and women, and a common room with a fireplace), three vegetarian meals a day, yoga classes, workshops, hot water, a washing machine and WiFi.',
          'About 4 hours of service a day, according to the needs of Varsana: the organic garden, gardening, vegetarian cooking, common areas or the restaurant. Classes and workshops are voluntary.',
          'There are Sadhana (spiritual practice) sessions open to everyone in the main temple, morning and afternoon.',
          'For anything important, speak directly with the volunteer leader assigned to you.',
          'If you need to work remotely, arrange it beforehand and keep your service hours.',
        ]),
        lista('Remember the agreements you accepted:', [
          'Vegetarian food.',
          'A life free of alcohol, drugs and other intoxicants.',
          'About 4 hours of service a day.',
          'Shared cabin and bathrooms.',
        ]),
        lista('What to bring (Varsana is in the mountains, so it can be cold and rainy):', [...volEn.recommendations.items]),
        'Take care of your personal belongings and let the team know about any incident.',
        'If your dates change, let us know as early as you can by replying to this email; we will recalculate your contribution. For any other question, just reply too.',
        'See you soon,',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Tu voluntariado en Varsana está confirmado',
    texto: [
      `Hola ${a.nombre},`,
      `¡Te damos la bienvenida al voluntariado de Varsana! Tu postulación quedó aceptada para tu estancia del ${fecha(a.llegada, 'es')} al ${fecha(a.salida, 'es')} (${noches}).`,
      lista('Tu llegada:', [
        'El ingreso es de 8:00 a. m. a 5:00 p. m. No hay recepción durante la noche, así que planea llegar en ese horario.',
        'Estamos a 40 minutos de Bogotá, en el kilómetro 28 vía a Girardot (Granada, Cundinamarca), frente al puente peatonal de Granada.',
        'En bus: desde los terminales Salitre o Sur de Bogotá, toma un bus hacia Fusagasugá y pídele al conductor que te deje en el puente peatonal de Granada. Justo ahí verás nuestra entrada en piedra.',
        'En carro: el parqueadero está antes del puente peatonal; sigue la señal hacia la vía destapada.',
      ]),
      lista('Tu estancia:', [
        `Tu aporte de manutención estimado es de ${cop(a.aporteEstimado)} (${cop(porNoche)} por noche), según lo que calculó el formulario. Apoya la alimentación, el hospedaje y los materiales.`,
        'Incluye hospedaje compartido en la cabaña de voluntarios (con zonas separadas para hombres y mujeres y un espacio común con chimenea), tres comidas vegetarianas al día, clases de yoga, talleres, agua caliente, lavadora y WiFi.',
        'Unas 4 horas diarias de servicio, según las necesidades de Varsana: huerta, jardinería, cocina vegetariana, espacios comunes o restaurante. Las clases y los talleres son voluntarios.',
        'Hay espacios de práctica espiritual (Sadhana) abiertos a todos en el templo principal, en la mañana y en la tarde.',
        'Ante cualquier situación importante, habla directamente con el líder de voluntariado que te asignen.',
        'Si necesitas trabajar en remoto, coordínalo antes y respeta tus horarios de servicio.',
      ]),
      lista('Recuerda los acuerdos que aceptaste:', [
        'Alimentación vegetariana.',
        'Vida libre de alcohol, drogas y otras formas de intoxicación.',
        'Unas 4 horas diarias de servicio.',
        'Cabaña y baños compartidos.',
      ]),
      lista('Qué traer (Varsana está en la montaña: puede hacer frío y llover):', [...volEs.recommendations.items]),
      'Cuida tus objetos personales y avísale al equipo de cualquier incidente.',
      'Si cambian tus fechas, avísanos lo antes posible respondiendo a este correo; recalculamos tu aporte. Para cualquier otra pregunta, también responde aquí.',
      '¡Te esperamos!',
      firma('es'),
    ].join('\n\n'),
  };
}
