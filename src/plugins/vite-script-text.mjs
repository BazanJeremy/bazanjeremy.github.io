// @ts-check
/**
 * `import code from './sound.ts?text'` gives a script, with all that it imports, as one
 * minified text to write in a page.
 *
 * Astro writes a small script in the page by itself, but as soon as two pages share a
 * module, it moves that module to a file of its own. `dist/` has no `.js` file: with the
 * rule below, that is what answers the security alerts. See `docs/dependances.md`.
 *
 * Rolldown is the bundler inside Vite: no package is added.
 */
import { rolldown } from 'rolldown';

const QUERY = '?text';

/**
 * @param {string} file
 * @returns {Promise<{ code: string, files: string[] }>}
 */
export async function scriptText(file) {
  const bundle = await rolldown({ input: file, platform: 'browser' });
  const { output } = await bundle.generate({ format: 'iife', minify: true });
  await bundle.close();
  const [{ code, moduleIds }] = output;

  const foreign = moduleIds.filter((id) => id.includes('node_modules'));
  if (foreign.length) throw new Error(`The site ships no dependency, and ${file} imports ${foreign.join(', ')}`);
  if (/<\/script|<!--/i.test(code)) throw new Error(`${file} cannot be written in a page: it would end its own tag`);
  return { code: code.trim(), files: moduleIds };
}

/** @returns {import('vite').Plugin} */
export default function scriptTextPlugin() {
  return {
    name: 'script-text',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith(QUERY)) return;
      const { code, files } = await scriptText(id.slice(0, -QUERY.length));
      for (const file of files) this.addWatchFile(file);
      return `export default ${JSON.stringify(code)}`;
    },
  };
}
