/** Textos propios de src/pages/contacto.astro (el resto vive en translations.ts → `contacto`). */
export const es = {
  addressLine1: 'Km 28, Vía Silvania – Granada',
  addressLine2: 'Granada, Cundinamarca',
  mapTitle: 'Ubicación de Varsana Eco Yoga Aldea en Granada, Cundinamarca',
  roadImageAlt: 'Vista aérea del templo de Varsana entre las montañas de Granada',
  honeypotLabel: 'Sitio web (deja este campo vacío)',
  sending: 'Enviando...',
  success: '✅ ¡Mensaje enviado! Te responderemos pronto.',
  errorPrefix: '❌ ',
  connectionError: '❌ Error de conexión. Intenta de nuevo.',
  genericError: 'No pudimos enviar tu mensaje. Intenta de nuevo.',
  errors: {
    forbidden_origin: 'No pudimos enviar el formulario desde esta página. Recárgala e inténtalo de nuevo.',
    rate_limited: 'Enviaste varios mensajes seguidos. Espera un minuto e inténtalo de nuevo.',
    missing_fields: 'Completa tu nombre, tu correo y el mensaje.',
    invalid_email: 'Revisa tu correo: parece que le falta algo (por ejemplo, nombre@correo.com).',
    too_long: 'El mensaje es demasiado largo. Acórtalo un poco, por favor.',
    server_error: 'No pudimos enviar tu mensaje. Escríbenos por WhatsApp al +57 321 4538242.',
  },
};

export const en = {
  addressLine1: 'Km 28, Silvania – Granada Road',
  addressLine2: 'Granada, Cundinamarca',
  mapTitle: 'Location of Varsana Eco Yoga Aldea in Granada, Cundinamarca',
  roadImageAlt: 'Aerial view of the Varsana temple in the mountains of Granada',
  honeypotLabel: 'Website (leave this field empty)',
  sending: 'Sending...',
  success: '✅ Message sent! We will get back to you soon.',
  errorPrefix: '❌ ',
  connectionError: '❌ Connection error. Please try again.',
  genericError: 'We could not send your message. Please try again.',
  errors: {
    forbidden_origin: 'We could not send the form from this page. Please reload it and try again.',
    rate_limited: 'You sent several messages in a row. Please wait a minute and try again.',
    missing_fields: 'Please fill in your name, your email and the message.',
    invalid_email: 'Please check your email: something seems to be missing (for example, name@mail.com).',
    too_long: 'The message is too long. Please shorten it a little.',
    server_error: 'We could not send your message. Write to us on WhatsApp at +57 321 4538242.',
  },
} satisfies typeof es;
