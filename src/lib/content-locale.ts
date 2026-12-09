/**
 * Contenido por idioma. Cada entrada en español vive en
 * `src/content/<colección>/<slug>.mdoc` y su traducción al inglés en
 * `src/content/<colección>/en/<slug>.mdoc`, así que el id de la versión en
 * inglés es `en/<slug>`.
 *
 * Reglas:
 * - Las URL, los enlaces y todo lo que viaja a pagos (contentId de Bold,
 *   /api/checkout, D1, Opsroom) usan SIEMPRE el slug base en español
 *   (`baseSlug`), nunca `en/...`.
 * - Si falta la traducción de una entrada, se muestra la española.
 */
import { getCollection, getEntry, type CollectionEntry, type CollectionKey } from 'astro:content';

const EN_PREFIX = 'en/';

/** true si el id corresponde a una traducción (`en/<slug>`). */
export function isTranslationId(id: string): boolean {
  return id.startsWith(EN_PREFIX);
}

/** Slug base (español) de una entrada o id: `en/pasadia-basico` → `pasadia-basico`. */
export function baseSlug(entry: { id: string } | string): string {
  const id = typeof entry === 'string' ? entry : entry.id;
  return isTranslationId(id) ? id.slice(EN_PREFIX.length) : id;
}

/**
 * Entrada en el idioma pedido: `en/<slug>` si locale es 'en' y existe; si no,
 * la española. Un slug con '/' no es un slug base y no se resuelve.
 */
export async function getLocalizedEntry<C extends CollectionKey>(
  collection: C,
  slug: string | undefined,
  locale: string,
): Promise<CollectionEntry<C> | undefined> {
  if (!slug || slug.includes('/')) return undefined;
  if (locale === 'en') {
    const en = (await getEntry(collection as any, `${EN_PREFIX}${slug}`)) as CollectionEntry<C> | undefined;
    if (en) return en;
  }
  return (await getEntry(collection as any, slug)) as CollectionEntry<C> | undefined;
}

/** Solo las entradas en español (las originales, una por slug). */
export async function getSpanishCollection<C extends CollectionKey>(collection: C): Promise<CollectionEntry<C>[]> {
  const all = (await getCollection(collection)) as CollectionEntry<C>[];
  return all.filter((e) => !isTranslationId(e.id));
}

/**
 * Una entrada por slug base, en el idioma pedido: para 'en' cada entrada
 * española se sustituye por su traducción si existe (fallback por entrada).
 * Para enlazar, usar `baseSlug(entry)`, nunca `entry.id`.
 */
export async function getLocalizedCollection<C extends CollectionKey>(
  collection: C,
  locale: string,
): Promise<CollectionEntry<C>[]> {
  const all = (await getCollection(collection)) as CollectionEntry<C>[];
  const spanish = all.filter((e) => !isTranslationId(e.id));
  if (locale !== 'en') return spanish;
  const english = new Map(all.filter((e) => isTranslationId(e.id)).map((e) => [baseSlug(e), e]));
  return spanish.map((e) => english.get(e.id) ?? e);
}
