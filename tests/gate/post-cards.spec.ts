/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Une carte montre le dessin de son article, que `src/posts.ts` retrouve dans
 * l'article lui-même. Quand cette recherche échoue, rien ne casse : la carte
 * s'affiche sans image, ou avec celle d'un autre article.
 */
import { test, expect } from '@playwright/test';
import { basename } from 'node:path';
import { articlesByLang, pages } from '../fixtures/pages.ts';

test.describe('Cartes des articles', () => {
  for (const p of pages.filter((page) => page.kind !== 'article')) {
    test(`${p.path} — chaque carte montre le dessin de son article`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });

      const shown = await page.locator('main a[href*="/blog/"]').evaluateAll((cards) =>
        cards.map((card) => ({
          href: `${card.getAttribute('href')}/`,
          images: [...card.querySelectorAll('img')].map((img) => ({
            // `/_astro/<nom>.<hash>.svg` : seul le nom est stable.
            drawing: img.getAttribute('src')?.split('/').pop()?.split('.')[0],
            alt: img.getAttribute('alt'),
          })),
        })),
      );

      const posts = articlesByLang(p.lang);
      expect(shown, 'des cartes manquent, ou le sélecteur ne les trouve plus').toHaveLength(
        p.kind === 'home' ? 3 : posts.length,
      );

      // `alt` vide : le titre de la carte dit déjà ce que le lien ouvre.
      const expected = shown.map(({ href }) => {
        const drawing = posts.find((a) => a.path === href)?.drawing;
        return { href, images: drawing ? [{ drawing: basename(drawing, '.svg'), alt: '' }] : [] };
      });
      expect(shown).toEqual(expected);
    });
  }
});
