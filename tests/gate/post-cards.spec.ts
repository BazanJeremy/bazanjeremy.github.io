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
import { articlesByLang, inWorld, openedPages } from '../fixtures/pages.ts';

test.describe('Cartes des articles', () => {
  for (const p of openedPages.filter((page) => page.kind !== 'article')) {
    test(`${p.path} — chaque carte montre le dessin de son article`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });

      const shown = await page.locator('main li a[href*="/blog/"]').evaluateAll((cards) =>
        cards.map((card) => ({
          href: card.getAttribute('href'),
          images: [...card.querySelectorAll('img')].map((img) => ({
            // `/rayons-x/<nom>.svg`, `/jeu-video/<nom>.card.webp`… : on garde le nom.
            drawing: img.getAttribute('src')?.split('/').pop()?.split('.')[0],
            alt: img.getAttribute('alt'),
          })),
        })),
      );

      // Une carte ouvre l'article dans l'univers où elle est.
      const posts = articlesByLang(p.lang).map((a) => ({ ...a, path: inWorld(p.world, a.path) }));
      expect(shown, 'des cartes manquent, ou le sélecteur ne les trouve plus').toHaveLength(
        p.list?.size ?? posts.length,
      );

      // `alt` vide : le titre de la carte dit déjà ce que le lien ouvre.
      const expected = shown.map(({ href }) => {
        const drawing = posts.find((a) => a.path === href)?.drawing;
        return {
          href,
          images: [{ drawing: drawing ? basename(drawing, '.svg') : 'bagage', alt: '' }],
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
