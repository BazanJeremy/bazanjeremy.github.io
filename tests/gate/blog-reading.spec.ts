/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Un article se lit le long d'un décor, et une chose y reste à mi-hauteur de l'écran : la
 * porte du scanner, le doigt sur la corde, la lanterne, le coureur, le grimpeur. Rien ne la
 * tient que `position: sticky` : un parent rogné, une ligne de grille qui change, et elle
 * part avec la page sans rien casser.
 *
 * Ce décor passe aussi près des liens. Mesuré le 27.12 : dans l'univers guitare, « Plus
 * récents » était sous le manche. Le lien existait, menait au bon endroit, et personne ne
 * pouvait cliquer dessus.
 *
 * Et le grand titre d'une liste est réglé pour remplir la ligne : le même réglage coupe un
 * titre plus long. Vu le 27.12, en anglais, aux Rayons X à toutes les tailles et au jeu sur un
 * téléphone, alors que tout était vert : ces deux-là sont écrits par la feuille de style.
 *
 * Un décor peut enfin coûter trop cher à dessiner. Mesuré le 28.12 : au Japon, WebKit refaisait
 * les murs de la ruelle en entier à chaque image, et un clic a dépassé ses 10 s sur GitHub.
 */
import { test, expect, type Locator } from '@playwright/test';
import { dict, spoken } from '../fixtures/i18n.ts';
import { articles, articlesByLang, inWorld, worldPaths, worlds, type World } from '../fixtures/pages.ts';
import { gotoStyled, waitForStyle } from '../fixtures/styled-page.ts';

const MARK: Readonly<Record<World, string>> = {
  xray: '.gate',
  guitar: '.touch',
  japan: '.walker',
  sport: '.me',
  game: '.climber',
};
const { path: longest, tag } = articlesByLang('fr').reduce((a, b) => (b.length > a.length ? b : a));
const { blog } = dict.fr;
/** L'article où il y a le plus à lire : la page la plus haute. */
const tallest = inWorld('japan', articles.reduce((a, b) => (b.words > a.words ? b : a)).path);

test.describe('Lire le blog', () => {
  test(`${tallest} — les murs de la ruelle vont jusqu'au bout, sans se répéter`, async ({ page }) => {
    // Dès que ce dessin se répète, WebKit le refait en entier à chaque image, même ce qui sort de l'écran.
    // Chaque copie est donc une couche, et il en faut assez pour la page la plus haute.
    await gotoStyled(page, tallest);
    for (const [width, height] of [[320, 568], [761, 800], [1280, 800], [1920, 1080], [2560, 1440]] as const) {
      await page.setViewportSize({ width, height });
      const walls = await page.evaluate(async () => {
        const found: { drawing: string; repeated: boolean; holes: string[] }[] = [];
        for (const el of document.querySelectorAll('.article :is(.street, .street *, .opposite)')) {
          for (const pseudo of ['', '::before', '::after']) {
            const css = getComputedStyle(el, pseudo);
            const images = css.backgroundImage.match(/url\("[^"]+"\)|gradient\(/g) ?? [];
            const url = images.find((image) => /\/street[^/]*\.svg/.test(image))?.slice(5, -2);
            if (!url || !el.getClientRects().length) continue;
            const [, wide, tall] = (await (await fetch(url)).text()).match(/viewBox="0 0 (\d+) (\d+)"/)!.map(Number);
            const [w, h] = [parseFloat(css.width), parseFloat(css.height)];
            // « 100% », « -12px » ou « calc(100% - 12px) ».
            const place = (value: string, room: number) => {
              const [, share = 0] = value.match(/(-?[\d.]+)%/) ?? [];
              const [, sign = '', px = 0] = value.match(/(-?) ?([\d.]+)px/) ?? [];
              return (Number(share) / 100) * room + Number(sign + px);
            };
            const list = (value: string, i: number) => value.split(', ')[i % value.split(', ').length];
            const copies = images.flatMap((image, i) => {
              if (!image.includes(url)) return [];
              const width = parseFloat(list(css.backgroundSize, i));
              const [x, y] = [place(list(css.backgroundPositionX, i), w - width), parseFloat(list(css.backgroundPositionY, i))];
              return [{ x, y, right: x + width, bottom: y + (width * tall) / wide, repeat: list(css.backgroundRepeat, i) }];
            });
            // Un trou commence toujours au bord du mur, ou juste après une copie.
            const holes = [0, ...copies.map(({ bottom }) => bottom + 1)].flatMap((y) =>
              [0, ...copies.map(({ right }) => right + 1)].flatMap((x) =>
                x > w || y > h || copies.some((c) => c.x < x + 1 && c.right > x - 1 && c.y < y + 1 && c.bottom > y - 1) ? [] : [`${Math.round(x)}, ${Math.round(y)}`],
              ),
            );
            found.push({ drawing: url.split('/').pop()!.split('.')[0], repeated: copies.some(({ repeat }) => repeat !== 'no-repeat'), holes });
          }
        }
        return found;
      });
      const expected = (width > 760 ? ['street', 'street-lights', 'street', 'street-lights'] : ['street', 'street-lights']);
      expect(walls, `à ${width} px`).toEqual(expected.map((drawing) => ({ drawing, repeated: false, holes: [] })));
    }
  });

  for (const world of worlds) {
    const path = inWorld(world, longest);

    test(`${path} — le repère reste à mi-écran pendant toute la lecture`, async ({ page }) => {
      await gotoStyled(page, path);
      for (const [width, height] of [[1280, 800], [375, 667], [844, 390]] as const) {
        await page.setViewportSize({ width, height });
        const seen = await page.evaluate(async (mark) => {
          const { top, height: length } = document.querySelector('.prose')!.getBoundingClientRect();
          const start = top + scrollY;
          const places: { top: number; bottom: number }[] = [];
          for (const share of [0, 0.5, 0.95]) {
            scrollTo({ top: start + length * share - innerHeight / 2, behavior: 'instant' });
            await new Promise(requestAnimationFrame);
            const box = document.querySelector(mark)!.getBoundingClientRect();
            places.push({ top: Math.round(box.top), bottom: Math.round(box.bottom) });
          }
          return places;
        }, MARK[world]);
        expect(seen, `à ${width} × ${height}, il se déplace`).toEqual(seen.map(() => seen[0]));
        expect(seen[0].top, `à ${width} × ${height}, il est trop bas`).toBeLessThanOrEqual(height / 2 + 1);
        expect(seen[0].bottom, `à ${width} × ${height}, il est trop haut`).toBeGreaterThanOrEqual(height / 2 - 1);
      }
    });

    test(`${path} — chaque partie a son repère numéroté`, async ({ page }) => {
      await gotoStyled(page, path);
      const parts = await page.locator('.prose h2').evaluateAll((els) =>
        els.map((el) => {
          const { content, display, visibility } = getComputedStyle(el, '::before');
          return [content.split(' / ')[0], getComputedStyle(el).counterIncrement, display !== 'none' && visibility === 'visible'];
        }),
      );
      expect(parts.length, 'cet article n\'a pas de partie : le test ne mesure rien').toBeGreaterThan(1);
      expect(parts).toEqual(parts.map(() => ['counter(part)', 'part 1', true]));
    });

    for (const list of ['/blog/', '/en/blog/'].map((path) => inWorld(world, path))) {
      test(`${list} — le grand titre tient en entier dans l'écran`, async ({ page }) => {
        await gotoStyled(page, list);
        // Un titre dessiné est un `::before`, que rien ne mesure : l'écrire à sa place, il a
        // la même police.
        await page.addStyleTag({ content: '[data-title]::before, [data-title]::after { content: none !important }' });
        for (const [width, height] of [[320, 640], [375, 667], [844, 390], [1280, 800], [1920, 1080]] as const) {
          await page.setViewportSize({ width, height });
          const lines = await page.locator('main h1, main [data-title]').evaluateAll((els) =>
            (els as HTMLElement[]).flatMap((el) => {
              if (el.dataset.title && !el.textContent) el.append(el.dataset.title);
              return [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim()).map((node) => {
                const text = document.createRange();
                text.selectNode(node);
                const { left, right } = text.getBoundingClientRect();
                return { left, right };
              });
            }),
          );
          expect(lines.length, 'aucun titre mesuré').toBeGreaterThan(0);
          for (const { left, right } of lines) {
            expect(left, `à ${width} px, coupé à gauche`).toBeGreaterThanOrEqual(0);
            expect(right, `à ${width} px, coupé à droite`).toBeLessThanOrEqual(width);
          }
        }
      });
    }

    // Un clic échoue si autre chose est posé sur le lien.
    for (const width of [1280, 375]) {
      test(`${worldPaths[world][0]} — de l'accueil à un article et retour, sans changer d'univers, à ${width} px`, async ({ page }) => {
        test.slow(); // dix pages dans un seul test
        const follow = async (link: Locator) => {
          await expect(link).toHaveAttribute('href');
          const to = await link.getAttribute('href');
          await link.click({ timeout: 10_000 });
          await page.waitForURL((url) => url.pathname === to, { timeout: 10_000 });
          await waitForStyle(page);
          return to;
        };
        const inNav = (name: string, link: string) =>
          page.getByRole('navigation', { name, exact: true }).getByRole('link', { name: spoken(link) });
        const home = worldPaths[world][0];
        const list = inWorld(world, '/blog/');
        const posts = articlesByLang('fr').map((a) => inWorld(world, a.path));

        await page.setViewportSize({ width, height: width === 375 ? 667 : 800 });
        await gotoStyled(page, home);
        expect(await follow(page.locator(`main a[href="${list}"]`))).toBe(list);
        expect(await follow(inNav(blog.pages, blog.older))).toBe(`${list}page/2/`);
        expect(await follow(inNav(blog.pages, blog.newer))).toBe(list);
        expect(await follow(inNav(blog.tag_choice, tag))).toContain(`${list}categorie/`);
        expect(await follow(inNav(blog.tag_choice, blog.tag_all))).toBe(list);

        const first = await follow(page.locator('main li a:has(img)').first());
        expect(posts).toContain(first);
        const second = await follow(inNav(blog.pages, blog.older));
        expect(posts.filter((path) => path !== first)).toContain(second);
        expect(await follow(inNav(blog.pages, blog.newer))).toBe(first);
        expect(await follow(page.locator('.back'))).toBe(list);
        expect(await follow(page.locator('.menu').getByRole('link', { name: dict.fr.hero.name, exact: true }))).toBe(home);
      });
    }
  }
});
