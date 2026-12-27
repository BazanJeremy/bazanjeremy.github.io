// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import scrollableTables from './src/plugins/satteri-scrollable-tables.mjs';
import scriptText from './src/plugins/vite-script-text.mjs';
import worlds from './src/worlds/paths.json' with { type: 'json' };

// The other worlds show the same content as the X-ray one, articles included:
// search engines only need the first.
const { xray: _first, ...variants } = worlds;
const variantPaths = Object.values(variants).flatMap(Object.values);

// https://astro.build/config
export default defineConfig({
  site: 'https://bazanjeremy.github.io',
  i18n: {
    defaultLocale: 'fr',
    locales: ['fr', 'en'],
    routing: {
      // fr served at /, en served at /en/
      prefixDefaultLocale: false,
    },
  },
  // Les tableaux Markdown sortent dans une région défilable focalisable : le
  // scrollport doit être atteignable au clavier, et le plugin porte la mesure
  // qui l'a décidé. `satteri()` est le processeur PAR DÉFAUT d'Astro 7 — on ne
  // le remplace pas, on le rappelle juste avec un plugin, ce qui laisse le
  // rendu des 22 articles inchangé.
  markdown: {
    processor: satteri({ hastPlugins: [scrollableTables] }),
  },
  integrations: [
    sitemap({
      filter: (page) => !variantPaths.some((path) => new URL(page).pathname.startsWith(path)),
    }),
  ],
  vite: {
    plugins: [tailwindcss(), scriptText()],
  },
});
