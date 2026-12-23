/**
 * Plain-text version of the WrapIA prompt: /wrapia-2026-fr.txt and -en.txt.
 *
 * EXTRACTED from the article at build time, never copied into `public/`: a
 * second copy would silently keep the old wording the first time the prompt is
 * corrected — the very defect the article is about.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';

export const getStaticPaths = (async () => {
  const slugs = ['wrapia-bilan-annee-ia', 'wrapia-year-with-ai'];
  const posts = await getCollection('blog', ({ data }) => slugs.includes(data.slug) && !data.draft);

  return posts.map(({ data, body = '' }) => {
    // CRLF: a Windows checkout must produce the same file as the CI.
    const blocks = [...body.replace(/\r\n/g, '\n').matchAll(/^```text\n(.*?)^```$/gms)];
    // Fail the build rather than publish an empty or truncated prompt.
    if (blocks.length !== 1) {
      throw new Error(`${data.slug}: expected exactly one \`\`\`text block, found ${blocks.length}`);
    }
    return { params: { lang: data.lang }, props: { prompt: blocks[0][1] } };
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.prompt);
