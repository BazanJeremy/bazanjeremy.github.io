/**
 * Pages that list the articles, in one world: all of them, then one series per
 * category. And the latest ones, with the way to these pages.
 *
 * /blog/ · /blog/page/2/ · /blog/categorie/ia-qa/ · /blog/categorie/ia-qa/page/2/
 */
import { useTranslations, type AltPaths, type Locale } from './i18n/utils';
import { blogPath, inEveryWorld, type WorldId } from './worlds/addresses';
import { getCards, type Card } from './worlds/content';

const PER_PAGE = 6;

/** How many articles a home page shows. The stylesheet of each world is drawn for this number. */
const LATEST = 10;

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
export const listPath = (world: WorldId, lang: Locale, tag?: string, page = 1) =>
  blogPath(world, lang) +
  (tag ? `${categoryWord[lang]}/${slugify(tag)}/` : '') +
  (page > 1 ? `page/${page}/` : '');

const pick = (posts: Card[], tag?: string) => (tag ? posts.filter((post) => post.tag === tag) : posts);

const countPages = (posts: Card[]) => Math.max(1, Math.ceil(posts.length / PER_PAGE));

/** The way to each list: every article, under the name of `all`, then the categories, the fullest first. */
const getChoices = (world: WorldId, lang: Locale, posts: Card[], all: string) =>
  [undefined, ...new Set(posts.map(({ tag }) => tag))]
    .map((tag) => ({
      tag,
      label: tag ?? all,
      count: pick(posts, tag).length,
      href: listPath(world, lang, tag),
      current: false,
    }))
    .sort((a, b) => b.count - a.count);

export type Choice = ReturnType<typeof getChoices>[number];

/** What a home page shows, and the foot of an article: the latest ones, then the way to all of them. */
export async function getLatest(world: WorldId, lang: Locale, except?: string) {
  const posts = await getCards(world, lang);
  return {
    posts: posts.filter(({ slug }) => slug !== except).slice(0, LATEST),
    choices: getChoices(world, lang, posts, useTranslations(lang).blog.all),
  };
}

/** Every list page of one world and one language, in the shape `getStaticPaths` expects. */
export async function getLists(world: WorldId, lang: Locale) {
  const { blog, nav } = useTranslations(lang);
  const otherLang = lang === 'fr' ? 'en' : 'fr';
  const posts = await getCards(world, lang);
  const otherPosts = await getCards(world, otherLang);

  const choices = getChoices(world, lang, posts, blog.tag_all);

  return choices.flatMap(({ tag }) => {
    const selection = pick(posts, tag);
    const pageCount = countPages(selection);

    // The same category in the other language is the one its translated articles
    // carry. Without any, the toggle leads to the list of every article.
    const slugs = selection.map(({ translationSlug }) => translationSlug);
    const otherTag = tag && otherPosts.find(({ slug }) => slugs.includes(slug))?.tag;
    const otherPageCount = countPages(pick(otherPosts, otherTag));

    return Array.from({ length: pageCount }, (_, i) => {
      const page = i + 1;
      const path = listPath(world, lang, tag, page);
      const otherPage = tag && !otherTag ? 1 : Math.min(page, otherPageCount);
      const title = [blog.heading, tag, page > 1 && `page ${page}`].filter(Boolean).join(' · ');
      return {
        params: { list: path.slice(blogPath(world, lang).length, -1) || undefined },
        props: {
          lang,
          /** For `World.astro`. */
          meta: {
            title: `${title} — ${nav.brand}`,
            description: blog.index_description,
            altPaths: {
              [lang]: path,
              [otherLang]: listPath(world, otherLang, otherTag, otherPage),
            } as AltPaths,
            worldPaths: inEveryWorld((id) => listPath(id, lang, tag, page)),
          },
          choices: choices.map((choice) => ({ ...choice, current: choice.tag === tag })),
          posts: selection.slice(i * PER_PAGE, page * PER_PAGE),
          /** For `Folios.astro`. */
          folios: { world, lang, tag, page, pageCount },
        },
      };
    });
  });
}

export type ListPage = Awaited<ReturnType<typeof getLists>>[number]['props'];
