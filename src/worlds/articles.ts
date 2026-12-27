/** The pages of the articles, in one world. */
import type { MarkdownHeading } from 'astro';
import { useTranslations, type AltPaths, type Locale } from '../i18n/utils';
import { listPath } from '../lists';
import { getPosts, shareImage } from '../posts';
import { articlePath, blogPath, inEveryWorld, type WorldId } from './addresses';
import { getCards, typeset } from './content';

/** At 200 words a minute, and never less than one. */
function readingMinutes(body = '') {
  // Prose only: a fenced block is there to be copied, not read. Counting the
  // 370-line WrapIA prompt announced 13 min for 4 min of text. Same for an image:
  // its description must not lengthen the article for those who see it.
  const prose = body.replace(/^```.*?^```$|^!\[.*?$/gms, '');
  return Math.max(1, Math.round(prose.trim().split(/\s+/).length / 200));
}

/** Every article of one world and one language, in the shape `getStaticPaths` expects. */
export async function getArticles(world: WorldId, lang: Locale) {
  const { nav, blog } = useTranslations(lang);
  const otherLang = lang === 'fr' ? 'en' : 'fr';
  const posts = await getPosts(lang);
  const cards = await getCards(world, lang);

  return posts.map((post, i) => {
    const { slug, title, excerpt, tag, date, linkedin, translationSlug } = post.data;
    const headings = (post.rendered?.metadata?.headings ?? []) as MarkdownHeading[];
    return {
      params: { slug },
      props: {
        lang,
        /** For `render`, in the route. */
        post,
        /** For `World.astro`. */
        meta: {
          title: `${title} — ${nav.brand}`,
          description: excerpt,
          altPaths: {
            [lang]: articlePath(world, lang, slug),
            // Without a translation, the toggle leads to the list of the other language.
            [otherLang]: translationSlug
              ? articlePath(world, otherLang, translationSlug)
              : blogPath(world, otherLang),
          } as AltPaths,
          worldPaths: inEveryWorld((id) => articlePath(id, lang, slug)),
          ogImage: shareImage(slug),
          ogType: 'article' as const,
          publishedTime: date.toISOString(),
        },
        article: {
          ...cards[i],
          tagHref: listPath(world, lang, tag),
          minutes: readingMinutes(post.body),
          linkedin,
          /** Its sections, each with the `id` of its title in the text. */
          sections: headings
            .filter(({ depth }) => depth === 2)
            .map(({ slug: id, text }) => ({ id, title: typeset(text) })),
        },
        /** The articles before and after this one, newest first. */
        around: [
          { ...cards[i - 1], rel: 'prev', label: blog.newer },
          { ...cards[i + 1], rel: 'next', label: blog.older },
        ].filter(({ slug }) => slug),
      },
    };
  });
}

export type ArticlePage = Awaited<ReturnType<typeof getArticles>>[number]['props'];
