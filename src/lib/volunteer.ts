/**
 * Postulación al programa de voluntariado (/voluntariado/postular → POST /api/volunteer).
 *
 * Este módulo no importa nada del Worker: lo usan igual la página (validación
 * paso a paso en el navegador) y el endpoint (validación definitiva), así que
 * los dos aceptan y rechazan exactamente lo mismo y con los mismos códigos.
 *
 * Las etiquetas en español de este archivo son las que lee el equipo (Telegram,
 * Opsroom). Los textos que ve la persona viven en `i18n/dictionaries/voluntariadoForm.ts`.
 */

export const AREAS = {
  huerta: 'Huerta y agricultura orgánica',
  jardineria: 'Jardinería',
  cocina: 'Cocina vegetariana',
  restaurante: 'Restaurante (cocina, mesa, aseo)',
  limpieza: 'Limpieza de espacios comunes',
  construccion: 'Construcción natural y bioconstrucción',
  mantenimiento: 'Mantenimiento, carpintería y reparaciones',
  arte: 'Arte y manualidades',
  musica: 'Música',
  comunicacion: 'Fotografía, video y redes sociales',
  bienestar: 'Yoga, terapias y bienestar',
  ninos: 'Acompañamiento a niños',
} as const;

export const NIVELES = { aprendiz: 'quiere aprender', experiencia: 'con experiencia', ensenar: 'puede enseñar' } as const;
export const IDIOMAS = { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés', de: 'Alemán', it: 'Italiano', otro: 'Otro' } as const;
export const COMPANIA = { solo: 'Viene solo/a', pareja: 'Viene en pareja', familia: 'Viene en familia', amigos: 'Viene con amigos' } as const;
export const FLEXIBILIDAD = { fijas: 'fechas fijas', semana: 'puede mover una semana', flexible: 'fechas flexibles' } as const;
export const CANALES = {
  instagram: 'Instagram', facebook: 'Facebook', worldpackers: 'Worldpackers', workaway: 'Workaway',
  recomendacion: 'Recomendación', google: 'Google', otro: 'Otro',
} as const;
export const ACUERDOS = {
  vegetariana: 'Alimentación vegetariana',
  sinSustancias: 'Vida libre de alcohol y drogas',
  servicio: 'Unas 4 horas diarias de servicio',
  convivencia: 'Cabaña y baños compartidos',
} as const;

/** Aporte de manutención por noche según la duración (mismos valores que la página /voluntariado). */
export const APORTE_TIERS = [
  { hasta: 3, porNoche: 50000 },
  { hasta: 14, porNoche: 45000 },
  { hasta: Infinity, porNoche: 38000 },
] as const;

export const EDAD_MINIMA = 18;
export const NOCHES_MAX = 90;
export const MOTIVACION_MIN = 80;
export const LARGOS = {
  nombre: 120, email: 254, telefono: 40, pais: 80, corto: 500, motivacion: 2000, red: 120, enlace: 200,
} as const;

/** Mismo criterio que EMAIL_RE de form-guard.ts (ese módulo depende del Worker y no se puede importar aquí). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export type Area = keyof typeof AREAS;
export type Nivel = keyof typeof NIVELES;

export interface VolunteerApplication {
  llegada: string;
  salida: string;
  noches: number;
  flexibilidad: keyof typeof FLEXIBILIDAD;
  compania: keyof typeof COMPANIA;
  acompanantes: number;
  nombre: string;
  email: string;
  telefono: string;
  pais: string;
  edad: number;
  idiomas: (keyof typeof IDIOMAS)[];
  idiomaOtro: string;
  areas: { id: Area; nivel: Nivel }[];
  otrasHabilidades: string;
  experiencia: 'si' | 'no';
  experienciaDetalle: string;
  motivacion: string;
  aprender: string;
  acuerdos: (keyof typeof ACUERDOS)[];
  salud: string;
  instagram: string;
  enlace: string;
  canal: keyof typeof CANALES;
  canalOtro: string;
  aporteEstimado: number;
}

/**
 * Códigos por campo. La página los traduce; el servidor los devuelve en `fields`.
 * required · invalid · invalid_email · invalid_phone · date_past · date_far ·
 * stay_order · stay_long · underage · too_long · too_short · agreements · consent
 */
export type FieldError =
  | 'required' | 'invalid' | 'invalid_email' | 'invalid_phone' | 'date_past' | 'date_far'
  | 'stay_order' | 'stay_long' | 'underage' | 'too_long' | 'too_short' | 'agreements' | 'consent';

/** Campos de cada paso del formulario, en orden: la página valida solo los del paso visible. */
export const PASOS = [
  ['llegada', 'salida', 'flexibilidad', 'compania', 'acompanantes'],
  ['nombre', 'email', 'telefono', 'pais', 'edad', 'idiomas', 'idiomaOtro'],
  ['areas', 'otrasHabilidades', 'experiencia', 'experienciaDetalle'],
  ['motivacion', 'aprender', 'acuerdos', 'salud'],
  ['instagram', 'enlace', 'canal', 'canalOtro', 'consentimiento'],
] as const;

const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').trim();
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : []);

/** Noches entre dos fechas YYYY-MM-DD (negativo si salida es antes). */
export function nightsBetween(llegada: string, salida: string): number {
  return Math.round((Date.parse(`${salida}T12:00:00Z`) - Date.parse(`${llegada}T12:00:00Z`)) / 86_400_000);
}

export function aportePorNoche(noches: number): number {
  return (APORTE_TIERS.find((t) => noches <= t.hasta) ?? APORTE_TIERS[APORTE_TIERS.length - 1]).porNoche;
}

export function estimateAporte(noches: number): number {
  return noches > 0 ? noches * aportePorNoche(noches) : 0;
}

function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Valida y normaliza una postulación. `hoy` es la fecha de hoy en Colombia (YYYY-MM-DD).
 * Devuelve los datos limpios y los errores por campo (vacío = válida).
 */
export function checkApplication(raw: Record<string, unknown>, hoy: string): {
  data: VolunteerApplication;
  errors: Partial<Record<string, FieldError>>;
} {
  const errors: Partial<Record<string, FieldError>> = {};
  const req = (k: string, v: string, max: number) => {
    if (!v) errors[k] = 'required';
    else if (v.length > max) errors[k] = 'too_long';
    return v;
  };
  const opt = (k: string, v: string, max: number) => {
    if (v.length > max) errors[k] = 'too_long';
    return v;
  };

  // Paso 1 · fechas
  const llegada = str(raw.llegada);
  const salida = str(raw.salida);
  const manana = addDaysISO(hoy, 1);
  if (!llegada) errors.llegada = 'required';
  else if (!FECHA_RE.test(llegada) || Number.isNaN(Date.parse(llegada))) errors.llegada = 'invalid';
  else if (llegada < manana) errors.llegada = 'date_past';
  else if (llegada > addDaysISO(hoy, 365)) errors.llegada = 'date_far';
  if (!salida) errors.salida = 'required';
  else if (!FECHA_RE.test(salida) || Number.isNaN(Date.parse(salida))) errors.salida = 'invalid';
  const noches = !errors.llegada && !errors.salida ? nightsBetween(llegada, salida) : 0;
  if (!errors.llegada && !errors.salida) {
    if (noches < 1) errors.salida = 'stay_order';
    else if (noches > NOCHES_MAX) errors.salida = 'stay_long';
  }
  const flexibilidad = has(FLEXIBILIDAD, raw.flexibilidad) ? raw.flexibilidad : (errors.flexibilidad = 'required', 'fijas');
  const compania = has(COMPANIA, raw.compania) ? raw.compania : (errors.compania = 'required', 'solo');
  let acompanantes = 0;
  if (compania !== 'solo') {
    acompanantes = Number(str(raw.acompanantes) || '1');
    if (!Number.isInteger(acompanantes) || acompanantes < 1 || acompanantes > 10) { errors.acompanantes = 'invalid'; acompanantes = 1; }
  }

  // Paso 2 · quién eres
  const nombre = req('nombre', str(raw.nombre), LARGOS.nombre);
  const email = req('email', str(raw.email), LARGOS.email);
  if (email && !errors.email && !EMAIL_RE.test(email)) errors.email = 'invalid_email';
  const telefono = req('telefono', str(raw.telefono), LARGOS.telefono);
  if (telefono && !errors.telefono && (telefono.replace(/\D/g, '').length < 7 || !/^[+\d\s().-]+$/.test(telefono))) errors.telefono = 'invalid_phone';
  const pais = req('pais', str(raw.pais), LARGOS.pais);
  const edadTxt = str(raw.edad);
  const edad = Number(edadTxt);
  if (!edadTxt) errors.edad = 'required';
  else if (!Number.isInteger(edad) || edad > 99) errors.edad = 'invalid';
  else if (edad < EDAD_MINIMA) errors.edad = 'underage';
  const idiomas = [...new Set(list(raw.idiomas).filter((i): i is keyof typeof IDIOMAS => has(IDIOMAS, i)))];
  if (!idiomas.length) errors.idiomas = 'required';
  const idiomaOtro = idiomas.includes('otro') ? opt('idiomaOtro', str(raw.idiomaOtro), LARGOS.red) : '';

  // Paso 3 · qué traes
  const vistos = new Set<string>();
  const areas = list(raw.areas).flatMap((a) => {
    const o = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>;
    if (!has(AREAS, o.id) || vistos.has(o.id)) return [];
    vistos.add(o.id);
    return [{ id: o.id, nivel: has(NIVELES, o.nivel) ? o.nivel : 'aprendiz' as Nivel }];
  });
  if (!areas.length) errors.areas = 'required';
  const otrasHabilidades = opt('otrasHabilidades', str(raw.otrasHabilidades), LARGOS.corto);
  const experiencia = raw.experiencia === 'si' || raw.experiencia === 'no' ? raw.experiencia : (errors.experiencia = 'required', 'no' as const);
  const experienciaDetalle = experiencia === 'si' ? opt('experienciaDetalle', str(raw.experienciaDetalle), LARGOS.corto) : '';

  // Paso 4 · por qué Varsana
  const motivacion = req('motivacion', str(raw.motivacion), LARGOS.motivacion);
  if (motivacion && !errors.motivacion && motivacion.length < MOTIVACION_MIN) errors.motivacion = 'too_short';
  const aprender = opt('aprender', str(raw.aprender), LARGOS.corto);
  const acuerdos = [...new Set(list(raw.acuerdos).filter((a): a is keyof typeof ACUERDOS => has(ACUERDOS, a)))];
  if (acuerdos.length !== Object.keys(ACUERDOS).length) errors.acuerdos = 'agreements';
  const salud = opt('salud', str(raw.salud), LARGOS.corto);

  // Paso 5 · redes y envío
  const instagram = opt('instagram', str(raw.instagram), LARGOS.red);
  const enlace = opt('enlace', str(raw.enlace), LARGOS.enlace);
  const canal = has(CANALES, raw.canal) ? raw.canal : (errors.canal = 'required', 'otro' as const);
  const canalOtro = canal === 'otro' ? opt('canalOtro', str(raw.canalOtro), LARGOS.red) : '';
  if (raw.consentimiento !== true && raw.consentimiento !== 'true' && raw.consentimiento !== 'on') errors.consentimiento = 'consent';

  return {
    data: {
      llegada, salida, noches, flexibilidad, compania, acompanantes,
      nombre, email, telefono, pais, edad, idiomas, idiomaOtro,
      areas, otrasHabilidades, experiencia, experienciaDetalle,
      motivacion, aprender, acuerdos, salud,
      instagram, enlace, canal, canalOtro,
      aporteEstimado: estimateAporte(noches),
    },
    errors,
  };
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «3 mar → 18 mar 2027» para los avisos del equipo. */
export function formatStay(llegada: string, salida: string): string {
  const f = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MESES[m - 1]}`; };
  return `${f(llegada)} → ${f(salida)} ${salida.slice(0, 4)}`;
}

export const copCOP = (n: number) => '$' + n.toLocaleString('es-CO') + ' COP';

/** Líneas legibles de las áreas: «Huerta y agricultura orgánica (puede enseñar)». */
export function areaLines(app: Pick<VolunteerApplication, 'areas'>): string[] {
  return app.areas.map((a) => `${AREAS[a.id]} (${NIVELES[a.nivel]})`);
}

export function languagesLine(app: Pick<VolunteerApplication, 'idiomas' | 'idiomaOtro'>): string {
  return app.idiomas.map((i) => (i === 'otro' && app.idiomaOtro ? app.idiomaOtro : IDIOMAS[i])).join(', ');
}

export function companyLine(app: Pick<VolunteerApplication, 'compania' | 'acompanantes'>): string {
  return app.compania === 'solo' ? COMPANIA.solo : `${COMPANIA[app.compania]} (+${app.acompanantes})`;
}
