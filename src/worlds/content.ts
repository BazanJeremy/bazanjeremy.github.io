/**
 * What every world of the home page shows: the same tools, the same articles,
 * the same addresses. A world only decides how they look.
 */
import { useTranslations, type Locale } from '../i18n/utils';
import { getPosts } from '../posts';
import paths from './paths.json';

export type WorldId = keyof typeof paths;

/** In French, no line starts with a punctuation mark, a closing quote or a percent sign. */
export const typeset = (text: string) => text.replace(/ (?=[»:;?!%])/g, '\u00a0').replace(/« /g, '«\u00a0');

export async function getContent(lang: Locale) {
  const t = useTranslations(lang);
  const blog = `${lang === 'en' ? '/en' : ''}/blog/`;
  const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr-FR', { dateStyle: 'long' });

  const tools = t.portfolio.blocks.flatMap((block) =>
    block.repos.map((repo) => ({ ...repo, id: `tool-${repo.name}`, family: block.title }))
  );

  const posts = (await getPosts(lang)).map(({ data, drawing }) => ({
    title: typeset(data.title),
    excerpt: typeset(data.excerpt),
    tag: data.tag,
    day: day.format(data.date),
    href: `${blog}${data.slug}`,
    /** Name of its drawing, served in the colours of each world. */
    drawing: drawing?.src.split('/').pop()?.split('.')[0] ?? 'bagage',
  }));

  const [linkedin, github, email] = t.contact.items;
  return { t, blog, tools, posts, linkedin, github, email };
}
