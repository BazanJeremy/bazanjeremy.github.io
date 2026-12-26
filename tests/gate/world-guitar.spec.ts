/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'univers « Guitare » se découvre par gestes : accorder une corde, éclairer une
 * rosace, jouer un morceau, gratter un accord. Le script de la page ne fait que le son.
 * Chaque geste est une case cochée que la feuille de style lit : une règle qui ne
 * s'applique plus laisse du contenu hors d'atteinte sans que rien ne casse.
 *
 * Chaque geste est fait à la souris PUIS au clavier : ce ne sont pas les mêmes
 * éléments, la souris touche les étiquettes et le clavier les cases.
 */
import { test, expect, type Locator } from '@playwright/test';
import { homesOf } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const INPUTS = ['souris', 'clavier'] as const;

test.describe('Guitare', () => {
  for (const { path, lang } of homesOf('guitar')) {
    const { guitar } = dict[lang];

    for (const input of INPUTS) {
      /** Le même geste : cliquer ce qu'on voit, ou cocher la case au clavier. */
      const act = (seen: Locator, box: Locator) => (input === 'souris' ? seen.click() : box.press('Space'));

      test(`${path} — la corde de sol s'accorde, et se désaccorde (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const box = page.getByRole('checkbox', { name: guitar.opening.peg });
        const flat = page.getByText(guitar.opening.flat);
        const tuned = page.getByText(guitar.opening.tuned);
        // La bande du nom que porte la corde de sol : décalée quand elle sonne faux.
        const shift = () =>
          page.locator('.wide .string-3 .strip').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);
        await expect(flat).toBeVisible();
        await expect(tuned).toBeHidden();
        expect(await shift(), 'la corde de sol est déjà accordée').toBeGreaterThan(20);

        await act(page.locator('#peg'), box);
        await expect(box).toBeChecked();
        await expect(tuned).toBeVisible();
        await expect(flat).toBeHidden();
        expect(await shift(), 'le nom reste coupé en deux').toBe(0);

        await act(page.locator('#peg'), box);
        await expect(flat).toBeVisible();
        expect(await shift()).toBeGreaterThan(20);
      });

      test(`${path} — chaque rosace éclaire son étiquette, et la sienne seule (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const shown = page.locator('.tool').filter({ visible: true });
        const lead = page.getByText(guitar.tools.lead);
        await expect(lead).toBeVisible();
        await expect(shown).toHaveCount(0);

        const tools = repos(lang);
        for (const { name, description } of [4, 1, 6, 0, 7, 2, 5, 3].map((i) => tools[i])) {
          const box = page.getByRole('radio', { name, exact: true });
          await act(page.locator(`label[for="tool-${name}"]`), box);
          await expect(box).toBeChecked();
          await expect(shown.locator('h3')).toHaveText([name]);
          await expect(shown).toContainText(description);
          // La marqueterie posée autour de la caisse est celle de la rosace choisie.
          const [small, large] = await page.evaluate((tool) => {
            const wood = (svg: Element | null | undefined) => svg?.querySelector('circle')?.getAttribute('stroke');
            const laid = [...document.querySelectorAll('.ring')].filter((ring) => getComputedStyle(ring).opacity === '1');
            return [
              wood(document.querySelector(`label[for="tool-${tool}"] svg`)),
              laid.map((ring) => wood(ring.querySelector('svg'))).join(),
            ];
          }, name);
          expect(large, `la marqueterie de ${name}`).toBe(small);
        }
        await expect(lead).toBeHidden();
      });

      test(`${path} — le morceau se joue, et se rembobine (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const box = page.locator('#play');
        /** Ce qui reste à jouer, en pour cent. */
        const left = () =>
          page.locator('.played').evaluate((el) => parseFloat(getComputedStyle(el).clipPath.split(' ')[1]));
        expect(await left()).toBe(100);
        await act(page.locator('label[for="play"]'), box);
        await expect(box).toBeChecked();
        expect(await left()).toBe(0);
        await act(page.locator('label[for="play"]'), box);
        expect(await left()).toBe(100);
      });

      test(`${path} — l'accord se gratte (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const box = page.getByRole('checkbox', { name: guitar.contact.strum });
        const found = page.getByText(guitar.contact.found);
        await expect(page.getByText(guitar.contact.lead)).toBeVisible();
        await expect(found).toBeHidden();
        await act(page.locator('label[for="strum"]'), box);
        await expect(box).toBeChecked();
        await expect(found).toBeVisible();
        await expect(page.getByText(guitar.contact.lead)).toBeHidden();
        // Le médiator levé passe sous le titre : il doit rester à portée de main.
        await act(page.locator('label[for="strum"]'), box);
        await expect(box).not.toBeChecked();
      });
    }

    test(`${path} — chaque corde est sous l'étiquette qui la fait sonner`, async ({ page }) => {
      // Les cordes sont dessinées par un composant, leurs étiquettes placées par la
      // feuille de style : deux jeux de nombres, qui peuvent s'écarter.
      for (const [width, height] of [[1440, 900], [375, 667]]) {
        await page.setViewportSize({ width, height });
        await gotoStyled(page, path);
        const gaps = await page.evaluate(() =>
          [1, 2, 3, 4, 5, 6].map((n) => {
            const label = document.querySelector(`label[for="pluck-${n}"]`)?.getBoundingClientRect();
            const drawn = [...document.querySelectorAll(`.fretboard .string-${n} .core`)].find((el) => el.checkVisibility());
            // L'origine du groupe, pas sa boîte : la corde de sol pend, et Firefox compte
            // l'épaisseur du trait dans la boîte d'un dessin.
            const line = (drawn?.closest('g') as SVGGElement | null | undefined)?.getScreenCTM()?.f;
            return label && line !== undefined ? Math.abs((label.top + label.bottom) / 2 - line) : Infinity;
          }),
        );
        expect(Math.max(...gaps), `écart à chaque corde, à ${width}px : ${gaps.map(Math.round)}`).toBeLessThan(12);
      }
    });
  }
});
