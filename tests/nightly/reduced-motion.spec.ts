/**
 * NUIT — jamais bloquant. Projet `motion` (`reducedMotion: 'no-preference'`).
 *
 * La SEULE spec qui regarde du mouvement. Tout le reste de la suite tourne en
 * `reduce`, où chaque état de l'accueil est immédiat ; ici, on vérifie que le
 * mouvement a lieu quand le visiteur l'accepte, et surtout qu'il SE TERMINE.
 *
 * Le risque est là : sur l'accueil, un outil, un objet du sac ou une phrase part
 * masqué, et c'est la fin de l'animation qui le montre. Une animation rejetée par
 * le navigateur, ou figée, laisse donc du contenu invisible.
 *
 * On n'assère aucune image intermédiaire : un état lu en plein mouvement dépend de
 * la machine. On attend la fin, avec une borne.
 */
import { test, expect, type Page } from '@playwright/test';
import { homes, homesOf, homeStates, opacityOf, putHomeIn } from '../fixtures/home.ts';
import { dict } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

/**
 * Animations et transitions en cours. Finie, une animation `both` reste listée.
 *
 * Deux familles se disent « en cours » sans que rien ne bouge, et ne comptent pas :
 * une animation menée par le défilement, qui attend que le visiteur défile, et une
 * transition retardée d'un jour, par laquelle la page se souvient du dernier geste.
 */
const moving = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.timeline === document.timeline)
        .filter((a) => (a.effect?.getComputedTiming().delay ?? 0) < 3_600_000).length,
  );

test.describe('Le mouvement, quand il est accepté', () => {
  for (const { path, world } of homes) {
    test(`${path} — chaque geste bouge, puis s'arrête`, async ({ page }) => {
      test.slow(); // chaque geste jusqu'à sa vraie fin : dans le sport, la somme approche 26 s
      for (const state of homeStates[world].filter(({ boxes, still }) => boxes.length && !still)) {
        await gotoStyled(page, path);
        await expect.poll(() => moving(page), 'la page ne se calme pas à l\'ouverture').toBe(0);

        await putHomeIn(page, state);
        await expect.poll(() => moving(page), `« ${state.name} » ne bouge pas`).toBeGreaterThan(0);
        await expect
          .poll(() => moving(page), { message: `« ${state.name} » n'en finit pas`, timeout: 10_000 })
          .toBe(0);
      }
    });
  }

  for (const { path, lang } of homesOf('xray')) {
    const { bag, contact } = dict[lang].xray;

    test(`${path} — ce que le mouvement révèle finit visible`, async ({ page }) => {
      await gotoStyled(page, path);
      const shown = async (selector: string) => {
        await expect
          .poll(() => opacityOf(page, selector), {
            message: `${selector} reste masqué à la fin du mouvement`,
            timeout: 10_000,
          })
          .toBe(1);
        await expect(page.locator(selector).first()).toBeVisible();
      };

      // L'outil déjà choisi, puis un autre : le rayon passe et les notes arrivent.
      await page.locator('.trays').scrollIntoViewIfNeeded();
      await shown('input[name="tool"]:checked ~ .tool .notes');
      await page.locator('label.tray').last().click();
      await shown('input[name="tool"]:checked ~ .tool .notes');

      await page.locator('#scan').press('Space');
      await shown('.find-label');
      await shown('.result');
      await expect(page.getByText(bag.verdict)).toBeVisible();

      await page.locator('#door').press('Space');
      await shown('.answer');
      await expect(page.getByText(contact.looking)).toBeVisible();
    });

    test(`${path} — le tapis avance tant qu'on appuie`, async ({ page }) => {
      await gotoStyled(page, path);
      const position = () =>
        page.locator('.inside').evaluate((el) => parseFloat(getComputedStyle(el).translate));

      const before = await position();
      await page.locator('.hold').hover();
      await page.mouse.down();
      await expect.poll(position, 'le tapis ne bouge pas sous l\'appui').toBeGreaterThan(before);
      await expect(page.locator('#scan'), 'rien n\'est décidé avant de relâcher').not.toBeChecked();
      await page.mouse.up();
      await expect(page.locator('#scan')).toBeChecked();
    });
  }
});
