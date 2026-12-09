/**
 * Helpers de lectura para la colección de blog.
 * - getAllPosts: filtra por locale y ordena por fecha (más reciente primero).
 * - getPostsByTag: filtra por tag.
 * - getPostBySlug: busca un post por slug.
 */
import { getCollection } from 'astro:content';
import { getLocalizedCollection, isTranslationId } from './content-locale';

/**
 * Returns all blog posts, sorted by date descending (newest first).
 * One entry per post: the translation when it exists, otherwise the Spanish one.
 * Link with baseSlug(post), never post.id.
 */
export async function getAllPosts(locale = 'es') {
  const sourceItems = await getLocalizedCollection('blog', locale);
  return sourceItems.sort((a, b) =>
    new Date(b.data.date).getTime() - new Date(a.data.date).getTime()
  );
}

/**
 * Returns blog posts that have the given tag.
 */
export async function getPostsByTag(tag: string, locale = 'es') {
  const allPosts = await getAllPosts(locale);
  return allPosts.filter(p => p.data.tags?.includes(tag));
}

/**
 * Returns a single blog post by its slug.
 */
export async function getPostBySlug(slug: string) {
  const allPosts = await getCollection('blog');
  return allPosts.find(p => !isTranslationId(p.id) && p.id === slug);
}
