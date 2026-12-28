/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Une carte montre le dessin de son article, que `src/posts.ts` retrouve dans
 * l'article lui-même. Quand cette recherche échoue, rien ne casse : la carte
 * s'affiche sans image, ou avec celle d'un autre article.
 *
 * L'accueil montre les dix articles les plus récents, six sur un téléphone : un
 * article ajouté doit y arriver tout seul, même sans dessin. Dessous, un lien mène à
 * chaque liste. Sans lui, un article plus ancien ne se trouve plus depuis l'accueil.
 */
import { test, expect } from '@playwright/test';
import { basename } from 'node:path';
import { dict } from '../fixtures/i18n.ts';
import { articlesByLang, inWorld, LATEST, newestFirst, openedPages, pages } from '../fixtures/pages.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

/** Les cartes, pas les liens vers les listes : au Japon, eux aussi sont dans une `<ul>`. */
const CARDS = 'main li a[href*="/blog/"]:not(nav a)';

test.describe('Cartes des articles', () => {
  for (const p of openedPages.filter((page) => page.kind !== 'article')) {
    test(`${p.path} — chaque carte montre le dessin de son article`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });

      const shown = await page.locator(CARDS).evaluateAll((cards) =>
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
      const posts = newestFirst(p.lang).map((a) => ({ ...a, path: inWorld(p.world, a.path) }));
      expect(shown, 'des cartes manquent, ou le sélecteur ne les trouve plus').toHaveLength(
        p.list?.size ?? LATEST.wide,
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
        const latest = posts.slice(0, LATEST.wide).map((a) => a.path);
        expect(shown.map(({ href }) => href), 'les plus récents, dans l’ordre').toEqual(latest);
      }
    });
  }

  for (const p of openedPages.filter((page) => page.kind === 'home')) {
    test(`${p.path} — sous les articles, un lien vers chaque liste`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      const { all, tag_choice } = dict[p.lang].blog;
      /** Les Rayons X écrivent le nombre d'abord, les autres le nom : l'ordre des mots ne compte pas. */
      const words = (text: string | null) => (text ?? '').split(/\s+/).filter(Boolean).sort().join(' ');
      const links = await page
        .getByRole('navigation', { name: tag_choice, exact: true })
        .getByRole('link')
        .evaluateAll((els) => els.map((el) => ({ text: el.textContent, href: el.getAttribute('href') })));

      const lists = pages.filter(({ world, lang, list }) => world === p.world && lang === p.lang && list?.number === 1);
      const wanted = lists.map(({ path, list }) => ({
        name: list?.tag ?? all,
        count: articlesByLang(p.lang).filter((a) => !list?.tag || a.tag === list.tag).length,
        href: path,
      }));
      const byName = (a: { text: string }, b: { text: string }) => a.text.localeCompare(b.text);
      expect(links.map(({ text, href }) => ({ text: words(text), href })).sort(byName)).toEqual(
        wanted.map(({ name, count, href }) => ({ text: words(`${name} ${count}`), href })).sort(byName),
      );
      // Toute la veille d'abord, puis la catégorie la plus fournie.
      const counts = links.map(({ href }) => wanted.find((list) => list.href === href)!.count);
      expect(counts, 'du plus grand nombre au plus petit').toEqual([...counts].sort((a, b) => b - a));
    });

    test(`${p.path} — dix articles, six sur un téléphone, dix sur le papier`, async ({ page }) => {
      await gotoStyled(page, p.path);
      const cards = page.locator(CARDS).filter({ visible: true });
      await expect(cards).toHaveCount(LATEST.wide);
      await page.setViewportSize({ width: 375, height: 667 });
      await expect(cards).toHaveCount(LATEST.phone);
      // Une feuille A4 est moins large que bien des téléphones couchés : elle garde les dix.
      await page.emulateMedia({ media: 'print' });
      await expect(cards).toHaveCount(LATEST.wide);
    });
  }
});
