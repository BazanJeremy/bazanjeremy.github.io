/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Le bouton est le seul chemin d'un univers à l'autre. Un univers oublié dans la
 * liste, ou un lien vers l'autre langue, et une page entière devient introuvable
 * sans que rien ne casse.
 */
import { test, expect } from '@playwright/test';
import { homes } from '../fixtures/home.ts';
import { dict } from '../fixtures/i18n.ts';
import { worldPaths, worlds } from '../fixtures/pages.ts';
import { gotoStyled, waitForStyle } from '../fixtures/styled-page.ts';

/** Un doigt a besoin de place : la taille que WCAG 2.5.5 demande au niveau AAA. */
const FINGER = 44;

test.describe("Le bouton d'un univers à l'autre", () => {
  for (const { path, lang, world } of homes) {
    const copy = dict[lang].worlds;
    const wanted = worlds.map((id) => ({
      name: copy.names[id],
      to: worldPaths[id][lang === 'fr' ? 0 : 1],
      current: id === world ? 'page' : null,
    }));

    test(`${path} — tous les univers, en haut et en bas, et le bon en cours`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      for (const label of [copy.switch, copy.switch_low]) {
        const links = page.getByRole('navigation', { name: label, exact: true }).getByRole('link');
        const shown = await links.evaluateAll((els) =>
          els.map((el) => ({
            name: el.textContent?.trim(),
            to: el.getAttribute('href'),
            current: el.getAttribute('aria-current'),
          })),
        );
        expect(shown, label).toEqual(wanted);
      }
    });

    // Un test par geste : à eux deux, ils ouvrent vingt pages, trop pour un seul délai.
    for (const act of ['à la souris', 'au clavier']) {
      test(`${path} — chaque univers s'atteint ${act}`, async ({ page }) => {
        const links = page.getByRole('navigation', { name: copy.switch, exact: true }).getByRole('link');
        for (const [i, { to }] of wanted.entries()) {
          await gotoStyled(page, path);
          if (act === 'à la souris') await links.nth(i).click();
          else await links.nth(i).press('Enter');
          await page.waitForURL((url) => url.pathname === to);
          await waitForStyle(page);
          await expect(links.nth(i), `${to}, ${act}`).toHaveAttribute('aria-current', 'page');
        }
      });
    }

    test(`${path} — chaque nom tient dans son échantillon, sous un doigt`, async ({ page }) => {
      await gotoStyled(page, path);
      for (const width of [320, 375, 768, 1000, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const tight = await page.locator('.worlds a').evaluateAll(
          (els, finger) =>
            els
              .filter((el) => {
                const [zone, text] = [el, el.firstElementChild ?? el].map((e) => e.getBoundingClientRect());
                return zone.width < finger || zone.height < finger || text.left < zone.left || text.right > zone.right;
              })
              .map((el) => el.textContent?.trim()),
          FINGER,
        );
        expect(tight, `à ${width}px`).toEqual([]);
      }
    });
  }
});
