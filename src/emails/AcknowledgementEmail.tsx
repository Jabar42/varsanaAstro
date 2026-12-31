import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Img,
  Text,
  Hr,
  Tailwind,
  pixelBasedPreset,
} from 'react-email';

/**
 * Acuse de recibo inmediato para quien escribe por /contacto o se postula al
 * voluntariado. Solo repite el nombre y, en la postulación, las fechas: nunca el
 * mensaje libre (el formulario no debe servir para mandar texto ajeno desde
 * varsana.com) ni datos de salud.
 */
export type AcknowledgementKind = 'contacto' | 'voluntariado' | 'aporte' | 'voluntariadoPago';
export type AcknowledgementLocale = 'es' | 'en';

export interface AcknowledgementEmailProps {
  kind: AcknowledgementKind;
  locale: AcknowledgementLocale;
  nombre: string;
  /** Solo voluntariado: fechas ISO y noches. */
  llegada?: string;
  salida?: string;
  noches?: number;
  llegaHoy?: boolean;
  /** Aporte y pago del voluntariado: pesos recibidos. Solo aporte: si es un múltiplo exacto, cuántos tés. */
  monto?: number;
  tes?: number | null;
}

function formatDate(iso: string, locale: AcknowledgementLocale): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`));
}

/** Asunto, vista previa y párrafos del acuse, en el idioma de quien escribió. */
/**
 * Con qué nombre se saluda: solo el primero, con mayúscula inicial si la persona lo escribió todo en
 * minúsculas o en mayúsculas. «Hola Arley bernal» o «Hola JUAN PÉREZ GÓMEZ» suenan a máquina
 * (Jaime, 31-dic-2026).
 */
export function nombreDePila(nombre: string): string {
  const primero = nombre.trim().split(/\s+/)[0] ?? '';
  if (!primero) return '';
  const parejo = primero === primero.toLowerCase() || primero === primero.toUpperCase();
  return parejo && primero.length > 1 ? primero[0].toUpperCase() + primero.slice(1).toLowerCase() : primero;
}

export function acknowledgementCopy(p: AcknowledgementEmailProps): { subject: string; preview: string; parrafos: string[]; pie: string } {
  const en = p.locale === 'en';
  if (p.kind === 'contacto') {
    return en
      ? {
        subject: 'We received your message — Varsana',
        preview: 'Thank you for writing to Varsana Eco Yoga Village',
        parrafos: [
          'Thank you for writing to us. We received your message and will reply to this email as soon as we can.',
          'If you want to add something, just reply to this email.',
        ],
        pie: 'This is an automatic email sent because you wrote to us through varsana.com.',
      }
      : {
        subject: 'Recibimos tu mensaje — Varsana',
        preview: 'Gracias por escribir a Varsana Eco Yoga Aldea',
        parrafos: [
          'Gracias por escribirnos. Recibimos tu mensaje y te responderemos a este correo lo antes posible.',
          'Si quieres agregar algo, solo responde a este correo.',
        ],
        pie: 'Este es un correo automático porque nos escribiste desde varsana.com.',
      };
  }
  if (p.kind === 'aporte') {
    const monto = '$' + (p.monto ?? 0).toLocaleString('es-CO') + ' COP';
    const tes = p.tes ?? 0;
    return en
      ? {
        subject: 'Thank you for your contribution — Varsana',
        preview: 'We received your contribution to Varsana Eco Yoga Village',
        parrafos: [
          tes > 0
            ? `Thank you for treating us to ${tes === 1 ? 'a cup of tea' : `${tes} cups of tea`}. We received your contribution of ${monto}.`
            : `Thank you. We received your contribution of ${monto}.`,
          'It helps us look after the garden, the temple and community life at Varsana.',
          'This email is the record of your voluntary contribution. It is not a donation certificate for tax purposes.',
          'If you would like to write to us, just reply to this email.',
        ],
        pie: 'This is an automatic email sent because you made a contribution through varsana.com.',
      }
      : {
        subject: 'Gracias por tu aporte — Varsana',
        preview: 'Recibimos tu aporte a Varsana Eco Yoga Aldea',
        parrafos: [
          tes > 0
            ? `Gracias por invitarnos ${tes === 1 ? 'un té' : `${tes} tés`}. Recibimos tu aporte de ${monto}.`
            : `Gracias. Recibimos tu aporte de ${monto}.`,
          'Con él seguimos cuidando la huerta, el templo y la vida en comunidad de Varsana.',
          'Este correo es la constancia de tu aporte voluntario. No es un certificado de donación para efectos tributarios.',
          'Si quieres escribirnos, solo responde a este correo.',
        ],
        pie: 'Este es un correo automático porque hiciste un aporte desde varsana.com.',
      };
  }
  if (p.kind === 'voluntariadoPago') {
    // La constancia del pago del aporte de manutención: desde aquí el cupo sí está asegurado.
    const monto = '$' + (p.monto ?? 0).toLocaleString('es-CO') + ' COP';
    const noches = p.noches ? (en ? ` (${p.noches} night${p.noches === 1 ? '' : 's'})` : ` (${p.noches} noche${p.noches === 1 ? '' : 's'})`) : '';
    const fechas = p.llegada && p.salida
      ? en ? ` from ${formatDate(p.llegada, 'en')} to ${formatDate(p.salida, 'en')}${noches}` : ` del ${formatDate(p.llegada, 'es')} al ${formatDate(p.salida, 'es')}${noches}`
      : '';
    return en
      ? {
        subject: 'We received your contribution: your volunteer place is secured — Varsana',
        preview: 'Your place in the Varsana volunteer program is secured',
        parrafos: [
          `We received your maintenance contribution of ${monto}. Your place in the volunteer program is secured${fechas}.`,
          'Check-in is from 8:00 a.m. to 5:00 p.m. There is no reception at night, so please plan to arrive within those hours.',
          'This email is the receipt of your payment. If you need to change your dates or have any question, just reply to this email.',
        ],
        pie: 'This is an automatic email sent because you paid your volunteer contribution through varsana.com.',
      }
      : {
        subject: 'Recibimos tu aporte: tu cupo en el voluntariado está asegurado — Varsana',
        preview: 'Tu cupo en el voluntariado de Varsana está asegurado',
        parrafos: [
          `Recibimos tu aporte de manutención de ${monto}. Tu cupo en el voluntariado quedó asegurado${fechas}.`,
          'El ingreso es de 8:00 a. m. a 5:00 p. m. No hay recepción durante la noche, así que planea llegar en ese horario.',
          'Este correo es la constancia de tu pago. Si necesitas cambiar tus fechas o tienes alguna pregunta, solo responde a este correo.',
        ],
        pie: 'Este es un correo automático porque pagaste tu aporte de voluntariado desde varsana.com.',
      };
  }
  const estancia = p.llegada && p.salida
    ? en
      ? ` from ${formatDate(p.llegada, 'en')} to ${formatDate(p.salida, 'en')}${p.noches ? ` (${p.noches} night${p.noches === 1 ? '' : 's'})` : ''}`
      : ` del ${formatDate(p.llegada, 'es')} al ${formatDate(p.salida, 'es')}${p.noches ? ` (${p.noches} noche${p.noches === 1 ? '' : 's'})` : ''}`
    : '';
  return en
    ? {
      subject: 'We received your volunteer application — Varsana',
      preview: 'Thank you for applying to volunteer at Varsana',
      parrafos: [
        `Thank you for applying to volunteer at Varsana. We received your application${estancia}.`,
        p.llegaHoy
          ? 'Since you are arriving today, we will contact you on WhatsApp as soon as possible.'
          : 'We will review it and write to you by email.',
        'This email does not confirm your place yet: if your application is accepted, you will receive a payment link, and your place is secured once the full maintenance contribution is paid before you arrive. If you want to add something, just reply to this email.',
      ],
      pie: 'This is an automatic email sent because you applied through varsana.com.',
    }
    : {
      subject: 'Recibimos tu postulación al voluntariado — Varsana',
      preview: 'Gracias por postularte al voluntariado en Varsana',
      parrafos: [
        `Gracias por postularte al voluntariado en Varsana. Recibimos tu postulación${estancia}.`,
        p.llegaHoy
          ? 'Como llegas hoy, te contactaremos por WhatsApp lo antes posible.'
          : 'La revisaremos y te escribiremos por correo.',
        'Este correo todavía no confirma tu cupo: si tu postulación es aceptada, recibirás un enlace de pago, y el cupo se asegura con el pago completo del aporte de manutención antes de llegar. Si quieres agregar algo, solo responde a este correo.',
      ],
      pie: 'Este es un correo automático porque te postulaste desde varsana.com.',
    };
}

export default function AcknowledgementEmail(props: AcknowledgementEmailProps) {
  const { preview, parrafos, pie } = acknowledgementCopy(props);
  const saludo = props.locale === 'en' ? 'Hello' : 'Hola';
  return (
    <Html lang={props.locale}>
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
          theme: {
            extend: {
              colors: {
                rausch: '#52185B',
                saffron: '#F7941E',
                'sacred-sand': '#FAF9F6',
              },
            },
          },
        }}
      >
        <Head />
        <Preview>{preview}</Preview>
        <Body className="bg-sacred-sand font-sans">
          <Container className="max-w-xl mx-auto py-8 px-4">
            <Section className="text-center mb-8">
              {/* PNG: Gmail y Outlook no muestran SVG. El alt deja «Varsana» si el buzón bloquea imágenes. */}
              <Img
                src="https://varsana.com/logo/logo-correo.png"
                alt="Varsana"
                width="156"
                height="101"
                className="mx-auto"
              />
              <Text className="text-sm text-gray-500 m-0 mt-1">
                {props.locale === 'en' ? 'Eco Yoga Village' : 'Eco Yoga Aldea'}
              </Text>
            </Section>

            <Hr className="border-saffron border-solid my-6" />

            <Text className="text-lg text-gray-800 m-0 mb-4">
              {saludo} {nombreDePila(props.nombre)},
            </Text>
            {parrafos.map((p, i) => (
              <Text key={i} className="text-base text-gray-600 m-0 mb-4">
                {p}
              </Text>
            ))}

            <Hr className="border-gray-200 border-solid my-6" />

            <Section className="text-center">
              <Text className="text-sm text-gray-500 m-0 mb-1">
                Varsana Eco Yoga {props.locale === 'en' ? 'Village' : 'Aldea'}
              </Text>
              <Text className="text-xs text-gray-400 m-0 mb-4">
                Granada, Cundinamarca, Colombia
              </Text>
              <Text className="text-xs text-gray-400 m-0">{pie}</Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

AcknowledgementEmail.PreviewProps = {
  kind: 'voluntariado',
  locale: 'es',
  nombre: 'María García',
  llegada: '2027-03-03',
  salida: '2027-03-18',
  noches: 15,
} satisfies AcknowledgementEmailProps;

export { AcknowledgementEmail };
