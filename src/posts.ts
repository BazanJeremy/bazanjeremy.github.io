/**
 * Published articles of one language, newest first, each with its date and its
 * drawing.
 *
 * The date is the day the file reached the current branch, read from git. On
 * `main`, where each PR lands as a single squash commit, that is the day the
 * article went online. A `date` written in the frontmatter wins over it.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from './i18n/utils';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });

/** Path of every file ever added → day of its first commit, as YYYY-MM-DD. */
function readArrivalDays() {
  // A shallow clone shows every file as added by its only commit: each undated
  // article would silently take the date of the latest merge.
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    throw new Error(
      'Article dates are read from the git history, which this shallow clone does not have. ' +
        'In a workflow, set `fetch-depth: 0` on actions/checkout.'
    );
  }

  const days = new Map<string, string>();
  const log = git('log', '--diff-filter=A', '--no-renames', '--name-only', '--format=%x00%cs');
  for (const commit of log.split('\0').slice(1)) {
    const [day, ...files] = commit.trim().split(/\n+/);
    // Newest commit first, so the last write is the first arrival.
    for (const file of files) days.set(file, day);
  }
  return days;
}

let arrivalDays: Map<string, string> | undefined;

function arrivalDate(file = '') {
  arrivalDays ??= readArrivalDays();
  // Not committed yet: today, the date it would get if published now
  // (the `sv` locale writes a day as YYYY-MM-DD).
  return new Date(arrivalDays.get(file) ?? new Date().toLocaleDateString('sv'));
}

/** Every drawing of the blog, by path. */
const drawings = import.meta.glob<{ default: ImageMetadata }>('./content/blog/images/*.svg', {
  eager: true,
});

/** The drawing an article opens with, read from its own first image. */
const drawingOf = (images: string[] = []) =>
  drawings[(images[0] ?? '').replace('../', './content/blog/')]?.default;

/**
 * Share image of an article with a drawing, made by `scripts/og-image.mjs`.
 * The other articles keep the card of their language.
 */
export const shareImage = (slug: string) =>
  existsSync(`public/og/${slug}.png`) ? `/og/${slug}.png` : undefined;

/** The French slug of an article: the one name both its versions share. */
const frenchSlug = ({ lang, slug, translationSlug }: CollectionEntry<'blog'>['data']) =>
  lang === 'fr' ? slug : (translationSlug ?? slug);

export async function getPosts(lang: Locale) {
  const posts = await getCollection('blog', ({ data }) => data.lang === lang && !data.draft);
  return posts
    .map((post) => ({
      ...post,
      data: { ...post.data, date: post.data.date ?? arrivalDate(post.filePath) },
      drawing: drawingOf(post.rendered?.metadata?.imagePaths),
    }))
    // Articles of the same day follow that name, so that both languages list them alike.
    .sort(
      (a, b) =>
        b.data.date.valueOf() - a.data.date.valueOf() ||
        (frenchSlug(a.data) < frenchSlug(b.data) ? -1 : 1)
    );
}

export type Post = Awaited<ReturnType<typeof getPosts>>[number];
