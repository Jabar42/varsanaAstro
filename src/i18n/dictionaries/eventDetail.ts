/** Textos del detalle de evento (src/pages/events/[slug].astro). */
export const es = {
  metaTitle: '{title} | Varsana Eco Yoga Aldea',
  countdownTitle: 'Tiempo restante',
  days: 'días',
  hours: 'horas',
  mins: 'mins',
  secs: 'segs',
  organizedBy: 'Experiencia organizada por {host}',
  hostImageAlt: '{host}',
  people: '{n} personas',
  ended: 'Evento finalizado',
  endedNote: 'Esta fecha ya pasó. Mira los próximos eventos o escríbenos para saber cuándo se repite.',
};

export const en = {
  metaTitle: '{title} | Varsana Eco Yoga Aldea',
  countdownTitle: 'Time remaining',
  days: 'days',
  hours: 'hours',
  mins: 'mins',
  secs: 'secs',
  organizedBy: 'Experience hosted by {host}',
  hostImageAlt: '{host}',
  people: '{n} people',
  ended: 'This event has ended',
  endedNote: 'This date has passed. See upcoming events or write to us to find out when it runs again.',
} satisfies typeof es;
