/** The text of an article, from the HTML that Astro renders. */
import type { Locale } from '../i18n/utils';
import { articlePath, blogPath, type WorldId } from './addresses';
import { typeset } from './content';

/** An image alone in the first paragraph: each world shows its own version of that drawing. */
const OPENING = /^\s*<p><img\b[^>]*><\/p>\s*/;

/** What is not text to typeset: code, and the inside of a tag. */
const RAW = /(<pre\b.*?<\/pre>|<code\b.*?<\/code>|<(?:"[^"]*"|[^">])*>)/s;

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

export function readProse(html: string, world: WorldId, lang: Locale) {
  const [opening = ''] = OPENING.exec(html) ?? [];
  const alt = / alt="([^"]*)"/.exec(opening)?.[1] ?? '';

  // An article that quotes another one keeps the reader in the same world.
  const quoted = new RegExp(` href="(?:${import.meta.env.SITE})?${blogPath('xray', lang)}([\\w-]+)/?"`, 'g');
  const body = html
    .slice(opening.length)
    .replace(quoted, (_, slug) => ` href="${articlePath(world, lang, slug)}"`);

  return {
    /** The description of the drawing. */
    alt: alt.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name]),
    /** Everything else, as HTML. */
    body:
      lang === 'fr'
        ? body
            .split(RAW)
            .map((part, i) => (i % 2 ? part : typeset(part)))
            .join('')
        : body,
  };
}
