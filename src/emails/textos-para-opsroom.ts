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
 * La confirmación de que la postulación quedó aceptada. Solo dice lo que el sitio publica en /voluntariado (horario
 * de ingreso, lo que incluye la estancia, el aporte y los acuerdos que la persona aceptó al postularse).
 */
export function aceptacionDeVoluntariado(a: AceptacionVoluntariado): { asunto: string; texto: string } {
  const en = a.locale === 'en';
  const noches = `${a.noches} ${en ? (a.noches === 1 ? 'night' : 'nights') : (a.noches === 1 ? 'noche' : 'noches')}`;
  const porNoche = a.noches > 0 ? aportePorNoche(a.noches) : APORTE_TIERS[0].porNoche;
  if (en) {
    return {
      asunto: 'Your volunteer stay at Varsana is confirmed',
      texto: [
        `Hello ${a.nombre},`,
        `Welcome to the Varsana volunteer program! Your application has been accepted for your stay from ${fecha(a.llegada, 'en')} to ${fecha(a.salida, 'en')} (${noches}).`,
        [
          'For your arrival:',
          '- Check-in is from 8:00 a.m. to 5:00 p.m. There is no reception at night, so please plan to arrive within those hours.',
          `- Your estimated maintenance contribution is ${cop(a.aporteEstimado)} (${cop(porNoche)} per night), as the form calculated.`,
          '- Your stay includes shared lodging in the volunteer cabin, three vegetarian meals a day, yoga classes, workshops, hot water, a washing machine and WiFi.',
          '- Remember the agreements you accepted: vegetarian food, a life free of alcohol and drugs, about 4 hours of service a day, and a shared cabin and bathrooms.',
        ].join('\n'),
        'When you arrive, the volunteer team will welcome you and explain how the service is organized.',
        'If your dates change or you have any questions, just reply to this email.',
        'With love,',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Tu voluntariado en Varsana está confirmado',
    texto: [
      `Hola ${a.nombre},`,
      `¡Te damos la bienvenida al voluntariado de Varsana! Tu postulación quedó aceptada para tu estancia del ${fecha(a.llegada, 'es')} al ${fecha(a.salida, 'es')} (${noches}).`,
      [
        'Para tu llegada:',
        '- El ingreso es de 8:00 a. m. a 5:00 p. m. No hay recepción durante la noche, así que planea llegar en ese horario.',
        `- Tu aporte de manutención estimado es de ${cop(a.aporteEstimado)} (${cop(porNoche)} por noche), según lo que calculó el formulario.`,
        '- Tu estancia incluye hospedaje compartido en la cabaña de voluntarios, tres comidas vegetarianas al día, clases de yoga, talleres, agua caliente, lavadora y WiFi.',
        '- Recuerda los acuerdos que aceptaste: alimentación vegetariana, vida libre de alcohol y drogas, unas 4 horas diarias de servicio, y cabaña y baños compartidos.',
      ].join('\n'),
      'Al llegar, el equipo de voluntariado te recibirá y te contará cómo se organiza el servicio.',
      'Si cambian tus fechas o tienes alguna pregunta, solo responde a este correo.',
      'Con cariño,',
      firma('es'),
    ].join('\n\n'),
  };
}
