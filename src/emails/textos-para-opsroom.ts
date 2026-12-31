/**
 * Textos en llano que el sitio le pasa a Opsroom para que los mande el flujo desde el buzón contacto@varsana.com
 * (complemento Correo): así quedan en el buzón con lo que responda la persona.
 *
 * - El acuse del formulario de contacto: el flujo lo manda solo si Ananda no pudo responder (respaldo).
 * - La aceptación del voluntariado: el flujo la manda 12 horas después de la postulación (de una vez si la persona
 *   llega en menos de 48 horas), salvo que haya indicado algo de salud mental o psiquiátrico (eso lo revisa Ernesto).
 *   Lleva el enlace de pago: el cupo solo se asegura con el pago del 100 % del aporte antes de llegar.
 * - El recordatorio de pago: el flujo lo manda tres días antes de la llegada, solo si la persona no ha pagado.
 *
 * Los textos salen del sitio para que se escriban en un solo lugar y en los dos idiomas.
 */
import { acknowledgementCopy, nombreDePila, type AcknowledgementLocale } from '@/src/emails/AcknowledgementEmail';
import { APORTE_TIERS, aportePorNoche } from '@/src/lib/volunteer';
import { es as volEs, en as volEn } from '@/src/i18n/dictionaries/voluntariadoPage';

const firma = (locale: AcknowledgementLocale) => `Varsana Eco Yoga ${locale === 'en' ? 'Village' : 'Aldea'}`;
const cop = (n: number) => '$' + n.toLocaleString('es-CO') + ' COP';

/** El acuse del formulario de contacto, en texto llano, con su asunto. */
export function acuseDeContactoEnTexto(nombre: string, locale: AcknowledgementLocale): { asunto: string; texto: string } {
  const c = acknowledgementCopy({ kind: 'contacto', locale, nombre });
  return {
    asunto: c.subject,
    texto: [`${locale === 'en' ? 'Hello' : 'Hola'} ${nombreDePila(nombre)},`, ...c.parrafos, firma(locale), c.pie].join('\n\n'),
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
  /** El enlace de pago de la postulación (/pago/voluntariado?t=…). Falta solo si no se pudo guardar en D1. */
  pagoUrl?: string;
  /** Viene con alguien: el aporte es por persona y cada acompañante se postula y paga aparte. */
  acompanado?: boolean;
}

/** Cómo y a qué hora llegar: lo dicen igual la aceptación y la bienvenida de la víspera. */
const LLEGADA_ES = [
  'El ingreso es de 8:00 a. m. a 5:00 p. m. No hay recepción durante la noche, así que planea llegar en ese horario.',
  'Estamos a 40 minutos de Bogotá, en el kilómetro 28 vía a Girardot (Granada, Cundinamarca), frente al puente peatonal de Granada.',
  'En bus: desde los terminales Salitre o Sur de Bogotá, toma un bus hacia Fusagasugá y pídele al conductor que te deje en el puente peatonal de Granada. Justo ahí verás nuestra entrada en piedra.',
  'En carro: el parqueadero está antes del puente peatonal; sigue la señal hacia la vía destapada.',
];
const LLEGADA_EN = [
  'Check-in is from 8:00 a.m. to 5:00 p.m. There is no reception at night, so please plan to arrive within those hours.',
  'We are 40 minutes from Bogotá, at Kilometer 28 on the road to Girardot (Granada, Cundinamarca), across from the Granada pedestrian bridge.',
  'By bus: from the Salitre or Sur terminals in Bogotá, take a bus towards Fusagasugá and ask the driver to drop you off at the Granada pedestrian bridge. Right there you will see our stone entrance.',
  'By car: the parking lot is before the pedestrian bridge; follow the sign to the unpaved road.',
];

/**
 * La confirmación de que la postulación quedó aceptada. Solo dice lo que el sitio publica: /voluntariado (ingreso,
 * lo que incluye la estancia, el aporte, las recomendaciones de qué traer, la cabaña, el líder de voluntariado, el
 * trabajo remoto) y /hospedaje (cómo llegar). Las recomendaciones salen de la misma lista de la página.
 * Lleva el enlace de pago (pedido de Varsana, 31-dic; reemplaza el «sin enlace por ahora» del 19-dic): aceptar no
 * reserva; el cupo se asegura con el pago del 100 % del aporte antes de llegar. Si no hay enlace, lo dice y el
 * equipo lo manda (la tarea de Opsroom se lo pide).
 */
export function aceptacionDeVoluntariado(a: AceptacionVoluntariado): { asunto: string; texto: string } {
  const en = a.locale === 'en';
  const noches = `${a.noches} ${en ? (a.noches === 1 ? 'night' : 'nights') : (a.noches === 1 ? 'noche' : 'noches')}`;
  const porNoche = a.noches > 0 ? aportePorNoche(a.noches) : APORTE_TIERS[0].porNoche;
  const lista = (titulo: string, items: string[]) => [titulo, ...items.map((i) => `- ${i}`)].join('\n');
  if (en) {
    return {
      asunto: 'Your Varsana volunteer application was accepted: secure your place',
      texto: [
        `Hello ${nombreDePila(a.nombre)},`,
        `Welcome to the Varsana volunteer program! Your application has been accepted for your stay from ${fecha(a.llegada, 'en')} to ${fecha(a.salida, 'en')} (${noches}).`,
        lista('Secure your place:', [
          `Your place is secured once you pay 100% of your maintenance contribution before you arrive: ${cop(a.aporteEstimado)} (${cop(porNoche)} per night, ${noches}). It supports food, lodging and materials.`,
          a.pagoUrl ? `Pay online here: ${a.pagoUrl}` : 'We will send you the payment link in a separate message.',
          'Until we receive the payment your place is not reserved. When we receive it, the receipt arrives at this email address.',
          ...(a.acompanado ? ['The contribution is per person: each person coming with you must apply and pay their own contribution.'] : []),
        ]),
        lista('Your arrival:', LLEGADA_EN),
        lista('Your stay:', [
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
        'If your dates change, let us know by replying to this email before you pay; we will recalculate your contribution. For any other question, just reply too.',
        'See you soon,',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Tu postulación al voluntariado de Varsana fue aceptada: asegura tu cupo',
    texto: [
      `Hola ${nombreDePila(a.nombre)},`,
      `¡Te damos la bienvenida al voluntariado de Varsana! Tu postulación quedó aceptada para tu estancia del ${fecha(a.llegada, 'es')} al ${fecha(a.salida, 'es')} (${noches}).`,
      lista('Asegura tu cupo:', [
        `Tu cupo queda asegurado cuando pagas el 100 % de tu aporte de manutención antes de llegar: ${cop(a.aporteEstimado)} (${cop(porNoche)} por noche, ${noches}). Apoya la alimentación, el hospedaje y los materiales.`,
        a.pagoUrl ? `Paga en línea aquí: ${a.pagoUrl}` : 'Te enviaremos el enlace de pago en otro mensaje.',
        'Mientras no recibamos el pago, tu cupo no está reservado. Cuando lo recibamos, te llega la constancia a este correo.',
        ...(a.acompanado ? ['El aporte es por persona: cada persona que venga contigo debe postularse y pagar su propio aporte.'] : []),
      ]),
      lista('Tu llegada:', LLEGADA_ES),
      lista('Tu estancia:', [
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
      'Si cambian tus fechas, avísanos respondiendo a este correo antes de pagar; recalculamos tu aporte. Para cualquier otra pregunta, también responde aquí.',
      '¡Te esperamos!',
      firma('es'),
    ].join('\n\n'),
  };
}

/**
 * El recordatorio de pago: el flujo lo manda tres días antes de la llegada y solo si el sitio responde que la
 * postulación sigue sin pagar. No cancela nada: recuerda la regla y repite el enlace.
 */
export function recordatorioDePagoDeVoluntariado(a: Pick<AceptacionVoluntariado, 'nombre' | 'locale' | 'llegada' | 'aporteEstimado'> & { pagoUrl: string }): { asunto: string; texto: string } {
  if (a.locale === 'en') {
    return {
      asunto: 'Reminder: secure your place in the Varsana volunteer program',
      texto: [
        `Hello ${nombreDePila(a.nombre)},`,
        `Your volunteer stay at Varsana starts on ${fecha(a.llegada, 'en')} and we have not received your maintenance contribution of ${cop(a.aporteEstimado)} yet.`,
        'Your place is secured once the full contribution is paid before you arrive.',
        `Pay online here: ${a.pagoUrl}`,
        'If your plans changed or you have any question, just reply to this email.',
        'See you soon,',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Recordatorio: asegura tu cupo en el voluntariado de Varsana',
    texto: [
      `Hola ${nombreDePila(a.nombre)},`,
      `Tu voluntariado en Varsana empieza el ${fecha(a.llegada, 'es')} y todavía no hemos recibido tu aporte de manutención de ${cop(a.aporteEstimado)}.`,
      'Tu cupo queda asegurado cuando pagas el aporte completo antes de llegar.',
      `Paga en línea aquí: ${a.pagoUrl}`,
      'Si cambiaron tus planes o tienes alguna pregunta, responde a este correo.',
      '¡Te esperamos!',
      firma('es'),
    ].join('\n\n'),
  };
}

/**
 * Los dos correos de la víspera de la llegada (8:00 a. m. del día anterior). El flujo le pregunta al sitio y manda
 * uno solo: la bienvenida si ya pagó, o el último aviso si no. Ninguno cancela nada (Jaime, 31-dic-2026: quien llega
 * sin pagar depende de la disponibilidad).
 */
type Vispera = Pick<AceptacionVoluntariado, 'nombre' | 'locale' | 'llegada' | 'aporteEstimado'> & { pagoUrl: string };
export function bienvenidaDeVoluntariado(a: Omit<Vispera, 'aporteEstimado' | 'pagoUrl'>): { asunto: string; texto: string } {
  const lista = (titulo: string, items: readonly string[]) => [titulo, ...items.map((i) => `- ${i}`)].join('\n');
  if (a.locale === 'en') {
    return {
      asunto: 'Your volunteer stay at Varsana starts tomorrow',
      texto: [
        `Hello ${nombreDePila(a.nombre)},`,
        `Tomorrow, ${fecha(a.llegada, 'en')}, your volunteer stay at Varsana begins. Your contribution is paid and your place is secured.`,
        lista('Your arrival:', LLEGADA_EN),
        lista('What to bring (Varsana is in the mountains, so it can be cold and rainy):', [...volEn.recommendations.items]),
        'If something comes up and you cannot make it, let us know by replying to this email.',
        'See you tomorrow,',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Mañana empieza tu voluntariado en Varsana',
    texto: [
      `Hola ${nombreDePila(a.nombre)},`,
      `Mañana, ${fecha(a.llegada, 'es')}, empieza tu voluntariado en Varsana. Tu aporte ya está pagado y tu cupo está asegurado.`,
      lista('Tu llegada:', LLEGADA_ES),
      lista('Qué traer (Varsana está en la montaña: puede hacer frío y llover):', [...volEs.recommendations.items]),
      'Si surge algo y no puedes llegar, avísanos respondiendo a este correo.',
      '¡Te esperamos mañana!',
      firma('es'),
    ].join('\n\n'),
  };
}

export function ultimoAvisoDePagoDeVoluntariado(a: Vispera): { asunto: string; texto: string } {
  if (a.locale === 'en') {
    return {
      asunto: 'Last notice: your place in the Varsana volunteer program is not secured',
      texto: [
        `Hello ${nombreDePila(a.nombre)},`,
        `Tomorrow, ${fecha(a.llegada, 'en')}, your volunteer stay at Varsana begins and we have not received your maintenance contribution of ${cop(a.aporteEstimado)} yet.`,
        'Without the payment your place is not secured. If you arrive without having paid, your place depends on the availability we have that day.',
        `Pay online here: ${a.pagoUrl}`,
        'Once we receive the payment, the confirmation arrives at this email. If your plans changed or you are no longer coming, let us know by replying to this email.',
        firma('en'),
      ].join('\n\n'),
    };
  }
  return {
    asunto: 'Último aviso: tu cupo en el voluntariado de Varsana no está asegurado',
    texto: [
      `Hola ${nombreDePila(a.nombre)},`,
      `Mañana, ${fecha(a.llegada, 'es')}, empieza tu voluntariado en Varsana y todavía no hemos recibido tu aporte de manutención de ${cop(a.aporteEstimado)}.`,
      'Sin el pago tu cupo no está asegurado. Si llegas sin haber pagado, tu lugar depende de la disponibilidad que haya ese día.',
      `Paga en línea aquí: ${a.pagoUrl}`,
      'Cuando recibamos el pago, te llega la constancia a este correo. Si cambiaron tus planes o ya no vienes, avísanos respondiendo a este correo.',
      firma('es'),
    ].join('\n\n'),
  };
}
