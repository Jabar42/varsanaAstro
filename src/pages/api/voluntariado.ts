/**
 * GET /api/voluntariado — el programa de voluntariado para agentes (operación «voluntariado» de
 * /openapi.json). Todo sale de lo que ya publica el sitio: los textos de la página
 * /voluntariado (i18n/dictionaries/voluntariadoPage.ts), las reglas del formulario
 * (src/lib/volunteer.ts) y sus pasos (voluntariadoForm.ts). No hay una segunda copia que mantener.
 * `?locale=en` lo da en inglés.
 */
import type { APIRoute } from 'astro';
import { es as pageEs, en as pageEn } from '@/src/i18n/dictionaries/voluntariadoPage';
import { es as formEs, en as formEn } from '@/src/i18n/dictionaries/voluntariadoForm';
import { ACUERDOS, APORTE_TIERS, EDAD_MINIMA, NOCHES_MAX } from '@/src/lib/volunteer';
import { SITE, cop } from '@/src/lib/agent-api';

export const prerender = false;

export function programa(locale: 'es' | 'en') {
  const p = locale === 'en' ? pageEn : pageEs;
  const f = locale === 'en' ? formEn : formEs;
  const tramos = APORTE_TIERS.map((t, i) => ({
    noches: p.aporte.tiers[i]?.range ?? '',
    valor_por_noche: t.porNoche,
    texto: `${p.aporte.tiers[i]?.range ?? ''}: ${cop(t.porNoche)} ${p.aporte.perNight}`,
  }));
  return {
    nombre: p.bannerTitle,
    resumen: p.metaDescription,
    descripcion: p.introParagraphs.join('\n'),
    actividades: { horas_al_dia: p.activities.subtitle, labores: p.activities.items, nota: p.activities.note },
    incluye: p.includes.items,
    aporte: {
      explicacion: p.aporte.text,
      tramos,
      tarifas_texto: tramos.map((t) => t.texto).join(' · '),
      calculo: locale === 'en'
        ? 'Total = nights × the per-night amount of the range the stay falls in. The application form calculates it.'
        : 'Total = noches × el valor por noche del tramo de la estancia. El formulario de postulación lo calcula.',
      pago: `${p.aporte.secureTitle}: ${p.aporte.secureText}`,
      ingreso: `${p.aporte.checkinTitle}: ${p.aporte.checkinText}`,
    },
    requisitos: {
      edad_minima: EDAD_MINIMA,
      estancia_maxima_noches: NOCHES_MAX,
      acuerdos_de_convivencia: Object.keys(ACUERDOS).map((k) => f.options.acuerdos[k as keyof typeof f.options.acuerdos]),
    },
    vida_en_la_aldea: [p.practica.paragraph1, p.practica.paragraph2, p.practica.note].join('\n'),
    recomendaciones: p.recommendations.items,
    preguntas_frecuentes: p.faq.items.map((q) => ({ pregunta: q.question, respuesta: q.answer, puntos: q.bullets })),
    postular: {
      url: `${SITE}/voluntariado/postular`,
      url_en: `${SITE}/en/voluntariado/postular`,
      pagina_del_programa: locale === 'en' ? `${SITE}/en/voluntariado` : `${SITE}/voluntariado`,
      como: `${p.cta.hint}: ${f.steps.map((s) => s.title).join(' → ')}.`,
      despues: f.asideSteps.join(' '),
    },
    nota: p.legalNote,
  };
}

export const GET: APIRoute = ({ request }) => {
  const locale = new URL(request.url).searchParams.get('locale') === 'en' ? 'en' : 'es';
  return new Response(JSON.stringify(programa(locale)), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
  });
};
