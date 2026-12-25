/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Une carte montre le dessin de son article, que `src/posts.ts` retrouve dans
 * l'article lui-même. Quand cette recherche échoue, rien ne casse : la carte
 * s'affiche sans image, ou avec celle d'un autre article.
 *
 * L'accueil montre TOUS les articles, chacun en bagage : un article ajouté doit
 * y arriver tout seul, même sans dessin.
 */
import { test, expect } from '@playwright/test';
import { basename } from 'node:path';
import { articlesByLang, pages } from '../fixtures/pages.ts';

test.describe('Cartes des articles', () => {
  for (const p of pages.filter((page) => page.kind !== 'article')) {
    test(`${p.path} — chaque carte montre le dessin de son article`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });

      const shown = await page.locator('main li a[href*="/blog/"]').evaluateAll((cards) =>
        cards.map((card) => ({
          href: `${card.getAttribute('href')}/`,
          images: [...card.querySelectorAll('img')].map((img) => ({
            // `/_astro/<nom>.<hash>.svg` ou `/rayons-x/<nom>.svg` : on garde le nom.
            drawing: img.getAttribute('src')?.split('/').pop()?.split('.')[0],
            alt: img.getAttribute('alt'),
          })),
        })),
      );

      const posts = articlesByLang(p.lang);
      expect(shown, 'des cartes manquent, ou le sélecteur ne les trouve plus').toHaveLength(
        p.list?.size ?? posts.length,
      );

      // `alt` vide : le titre de la carte dit déjà ce que le lien ouvre.
      const withoutDrawing = p.kind === 'home' ? [{ drawing: 'bagage', alt: '' }] : [];
      const expected = shown.map(({ href }) => {
        const drawing = posts.find((a) => a.path === href)?.drawing;
        return {
          href,
          images: drawing ? [{ drawing: basename(drawing, '.svg'), alt: '' }] : withoutDrawing,
        };
      });
      expect(shown).toEqual(expected);

      if (p.kind === 'home') {
        const order = shown.map(({ href }) => href);
        expect([...order].sort(), 'chaque article une fois').toEqual(posts.map((a) => a.path).sort());
        const dates = order.map((path) => posts.find((a) => a.path === path)?.date ?? '');
        expect(dates, 'du plus récent au plus ancien').toEqual([...dates].sort().reverse());
      }
    });
  }
});
