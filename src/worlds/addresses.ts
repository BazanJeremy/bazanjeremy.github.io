/**
 * Addresses of the blog. Each world has the same pages, under its own home page:
 * those of the X-ray world are the first ones, `/blog/` and `/en/blog/`.
 */
import type { Locale } from '../i18n/utils';
import paths from './paths.json';

export type WorldId = keyof typeof paths;

/** The list of every article. */
export const blogPath = (world: WorldId, lang: Locale) => `${paths[world][lang]}blog/`;

export const articlePath = (world: WorldId, lang: Locale, slug: string) => `${blogPath(world, lang)}${slug}/`;

/** One page in each world, for the switch. */
export const inEveryWorld = (path: (world: WorldId) => string) =>
  Object.fromEntries(Object.keys(paths).map((id) => [id, path(id as WorldId)])) as Record<WorldId, string>;
