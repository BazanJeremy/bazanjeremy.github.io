/**
 * Pages that list the articles: all of them, then one series per category.
 *
 * /blog/ · /blog/page/2/ · /blog/categorie/ia-qa/ · /blog/categorie/ia-qa/page/2/
 */
import type { AltPaths, Locale } from './i18n/utils';
import { getPosts, type Post } from './posts';

const PER_PAGE = 6;

const root: AltPaths = { fr: '/blog/', en: '/en/blog/' };
const categoryWord: Record<Locale, string> = { fr: 'categorie', en: 'category' };

/** `Sécurité & QA` → `securite-qa` */
const slugify = (tag: string) =>
  tag
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Address of one page of a list. Without `tag`, the list of every article. */
export const listPath = (lang: Locale, tag?: string, page = 1) =>
  root[lang] +
  (tag ? `${categoryWord[lang]}/${slugify(tag)}/` : '') +
  (page > 1 ? `page/${page}/` : '');

const pick = (posts: Post[], tag?: string) =>
  tag ? posts.filter(({ data }) => data.tag === tag) : posts;

const countPages = (posts: Post[]) => Math.max(1, Math.ceil(posts.length / PER_PAGE));

/** Every list page of one language, in the shape `getStaticPaths` expects. */
export async function getLists(lang: Locale) {
  const otherLang = lang === 'fr' ? 'en' : 'fr';
  const posts = await getPosts(lang);
  const otherPosts = await getPosts(otherLang);

  const tags = [...new Set(posts.map(({ data }) => data.tag))];
  const categories = tags
    .map((tag) => ({ tag, count: pick(posts, tag).length }))
    .sort((a, b) => b.count - a.count);

  return [undefined, ...tags].flatMap((tag) => {
    const selection = pick(posts, tag);
    const pageCount = countPages(selection);

    // The same category in the other language is the one its translated articles
    // carry. Without any, the toggle leads to the list of every article.
    const slugs = selection.map(({ data }) => data.translationSlug);
    const otherTag = tag && otherPosts.find(({ data }) => slugs.includes(data.slug))?.data.tag;
    const otherPageCount = countPages(pick(otherPosts, otherTag));

    return Array.from({ length: pageCount }, (_, i) => {
      const page = i + 1;
      const path = listPath(lang, tag, page);
      const otherPage = tag && !otherTag ? 1 : Math.min(page, otherPageCount);
      const altPaths = {
        [lang]: path,
        [otherLang]: listPath(otherLang, otherTag, otherPage),
      } as AltPaths;
      return {
        params: { list: path.slice(root[lang].length, -1) || undefined },
        props: {
          lang,
          tag,
          page,
          pageCount,
          altPaths,
          categories,
          total: posts.length,
          posts: selection.slice(i * PER_PAGE, page * PER_PAGE),
        },
      };
    });
  });
}

export type ListPage = Awaited<ReturnType<typeof getLists>>[number]['props'];
