/**
 * What every world shows: the same tools, the same articles, the same addresses.
 * A world only decides how they look.
 */
import { useTranslations, type Locale } from '../i18n/utils';
import { getPosts } from '../posts';
import { articlePath, type WorldId } from './addresses';

/** In French, no line starts with a punctuation mark, a closing quote or a percent sign. */
export const typeset = (text: string) => text.replace(/ (?=[»:;?!%])/g, '\u00a0').replace(/« /g, '«\u00a0');

/** A label of the blog as HTML: its arrow is not read aloud, and U+FE0E keeps `↗` from being an emoji. */
export const withArrow = (label: string) =>
  label.replace(/[←→↗]/, '<i aria-hidden="true">$&</i>').replace('↗', '↗\ufe0e');

export function getContent(lang: Locale) {
  const t = useTranslations(lang);

  const tools = t.portfolio.blocks.flatMap((block) =>
    block.repos.map((repo) => ({ ...repo, id: `tool-${repo.name}`, family: block.title }))
  );

  const [linkedin, github, email] = t.contact.items;
  return { t, tools, linkedin, github, email };
}

/** The articles of one language, newest first, each with its address in this world. */
export async function getCards(world: WorldId, lang: Locale) {
  const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr-FR', { dateStyle: 'long' });

  return (await getPosts(lang)).map(({ data, drawing }, rank) => ({
    /** Its place among all of them, the newest being 0. */
    rank,
    slug: data.slug,
    href: articlePath(world, lang, data.slug),
    title: typeset(data.title),
    excerpt: typeset(data.excerpt),
    tag: data.tag,
    /** For `datetime`, and for the eye. */
    date: data.date.toISOString(),
    day: day.format(data.date),
    /** Name of its drawing, served in the colours of each world. */
    drawing: drawing?.src.split('/').pop()?.split('.')[0] ?? 'bagage',
    translationSlug: data.translationSlug,
  }));
}

export type Card = Awaited<ReturnType<typeof getCards>>[number];
