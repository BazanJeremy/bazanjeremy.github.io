/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Le blog existe dans les cinq univers : cinq mises en page des mêmes articles. Les autres
 * contrôles n'ouvrent que celui des Rayons X (`openedPages`). Ils valent pour les quatre
 * autres à une condition, vérifiée ici sur chacune de leurs pages : dire la même chose, et
 * mener aux mêmes endroits sans changer d'univers.
 */
import { test, expect } from '@playwright/test';
import { dict } from '../fixtures/i18n.ts';
import { articles, inWorld, pages, worlds } from '../fixtures/pages.ts';

const SITE = 'https://bazanjeremy.github.io';

/** Ce que disent des pages, sans leur habillage. Le HTML suffit : rien ne s'affiche. */
const read = (paths: string[]) =>
  Promise.all(
    paths.map(async (path) => {
      const doc = new DOMParser().parseFromString(await (await fetch(path)).text(), 'text/html');
      const all = (selector: string) => [...doc.querySelectorAll(selector)];
      const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      const values = (selector: string, name: string) => all(selector).map((el) => el.getAttribute(name));

      // Le décor répète des liens, que ni le clavier ni un lecteur d'écran n'atteignent. Et les
      // Rayons X ajoutent un sommaire, fait d'ancres : `gate/links-anchors` le suit.
      const links = all('a[href]:not(.worlds a, [aria-hidden="true"] a, [href^="#"])');
      const cards = links.filter((a) => a.closest('main li') && a.querySelector('img'));
      const said = {
        title: doc.title,
        lang: doc.documentElement.lang,
        canonical: values('link[rel="canonical"]', 'href'),
        alternates: all('link[rel="alternate"][hreflang]').length,
        shared: values('meta[property="og:url"]', 'content'),
        about: values('meta:is([name="description"], [property="og:image"], [property="article:published_time"])', 'content'),
        h1: all('h1').map(text),
        facts: all('.facts').map(text),
        drawings: values('main img:not([alt=""])', 'alt'),
        links: links.map((a) => a.getAttribute('href')!).sort(),
        cards: cards.map((a) => ({ to: a.getAttribute('href')!, text: text(a) })),
        switch: values('.worlds:not(.low) a', 'href'),
        here: all('.worlds:not(.low) a').findIndex((a) => a.getAttribute('aria-current') === 'page'),
        prose: '',
      };
      // Les adresses du texte sont déjà dans `links` ; le reste doit être le même au signe près.
      for (const a of all('.prose a')) a.removeAttribute('href');
      return { ...said, prose: all('.prose').map((el) => el.innerHTML).join() };
    }),
  );

test.describe('Le blog, dans chaque univers', () => {
  for (const world of worlds.filter((w) => w !== 'xray')) {
    for (const lang of ['fr', 'en'] as const) {
      const own = pages.filter((p) => p.world === world && p.lang === lang && p.kind !== 'home');

      test(`${inWorld(world, lang === 'fr' ? '/blog/' : '/en/blog/')} — les mêmes textes et les mêmes liens que les Rayons X`, async ({ page }) => {
        await page.goto(own[0].path, { waitUntil: 'domcontentloaded' });
        const here = await page.evaluate(read, own.map((p) => p.path));
        const xray = await page.evaluate(read, own.map((p) => p.canonical!));
        expect(own.length, 'aucune page à comparer').toBeGreaterThan(0);

        for (const [i, { path, canonical }] of own.entries()) {
          const { cards, ...said } = here[i];
          const { cards: _, ...wanted } = xray[i];
          expect(said, path).toEqual({
            ...wanted,
            title: `${dict[lang].worlds.names[world]} · ${wanted.title}`,
            alternates: 0,
            shared: [SITE + path],
            links: wanted.links.map((to) => (to.startsWith('/') ? inWorld(world, to) : to)).sort(),
            switch: worlds.map((w) => inWorld(w, canonical!)),
            here: worlds.indexOf(world),
          });
          expect(cards.length, `${path} : aucune carte`).toBeGreaterThan(0);
          const unnamed = cards.filter(({ to, text }) => {
            const title = articles.find((a) => inWorld(world, a.path) === to)?.title;
            return !title || !text.includes(title);
          });
          expect(unnamed, `${path} : cartes sans le titre de leur article`).toEqual([]);
        }
      });
    }
  }
});
