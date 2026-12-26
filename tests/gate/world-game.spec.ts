/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'univers « Jeu vidéo » se découvre par gestes : allumer un feu, frapper un bug
 * avec chaque outil, éclairer une carte, répondre à une question. Sans script, chaque
 * geste est une case cochée que la feuille de style lit : une règle qui ne s'applique
 * plus laisse du contenu hors d'atteinte sans que rien ne casse.
 *
 * Chaque geste est fait à la souris PUIS au clavier : ce ne sont pas les mêmes
 * éléments, la souris touche les étiquettes et le clavier les cases.
 */
import { test, expect, type Locator } from '@playwright/test';
import { homesOf, opacityOf } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const INPUTS = ['souris', 'clavier'] as const;

test.describe('Jeu vidéo', () => {
  for (const { path, lang } of homesOf('game')) {
    const { game, journey } = dict[lang];

    for (const input of INPUTS) {
      /** Le même geste : cliquer ce qu'on voit, ou cocher la case au clavier. */
      const act = (seen: Locator, box: Locator, key = 'Space') =>
        input === 'souris' ? seen.click() : box.press(key);

      test(`${path} — le feu éclaire le château, et s'éteint (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const box = page.locator('#fire');
        const label = page.locator('label[for="fire"]');
        const reached = page.getByText(game.opening.checkpoint);
        await expect(reached).toBeHidden();
        expect(await opacityOf(page, '.night-6'), 'le château est déjà éclairé').toBe(0);

        await act(label, box);
        await expect(box).toBeChecked();
        await expect(reached).toBeVisible();
        await expect(label).toHaveText(new RegExp(game.opening.put_out));
        expect(await opacityOf(page, '.night-6')).toBe(1);

        await act(label, box);
        await expect(reached).toBeHidden();
        expect(await opacityOf(page, '.night-6')).toBe(0);
      });

      test(`${path} — chaque outil frappe, se raconte, et le bug finit par tomber (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const told = page.locator('.tool h3').filter({ visible: true });
        const won = page.getByText(game.tools.won, { exact: true });
        // La jauge du bug : un huitième de moins à chaque outil.
        const life = () =>
          page.locator('.life i:last-child').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
        await expect(page.getByText(game.tools.lead)).toBeVisible();
        expect(await life()).toBe(1);

        // Dans le désordre : c'est le dernier choisi qui se raconte, pas le dernier de la liste.
        const names = repos(lang).map(({ name }) => name);
        const order = [4, 1, 6, 0, 7, 2, 5, 3].map((i) => names[i]);
        for (const [i, name] of order.entries()) {
          await expect(won, 'le bug tombe trop tôt').toBeHidden();
          const box = page.getByRole('radio', { name, exact: true });
          await act(page.locator(`label[for="tool-${name}"]`), box);
          await expect(box).toBeChecked();
          // Les autres sont encore là, dessous : on regarde celui qui est à lire.
          const read = await page.locator('.told').evaluate((el) => {
            const { left, top } = el.getBoundingClientRect();
            return document.elementFromPoint(left + 40, top + 30)?.closest('.tool')?.querySelector('h3')?.textContent;
          });
          expect(read).toBe(name);
          expect(await life()).toBeCloseTo(1 - (i + 1) / names.length, 2);
        }
        await expect(told.first()).toBeVisible();
        await expect(won).toBeVisible();
        expect(await opacityOf(page, '.melting'), 'le bug vaincu est encore là').toBe(0);

        const again = page.getByRole('button', { name: game.tools.again });
        await act(again, again, 'Enter');
        await expect(won).toBeHidden();
        expect(await life()).toBe(1);
        expect(await opacityOf(page, '.melting')).toBe(1);
      });

      test(`${path} — trois feux éclairent la carte (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const map = () => opacityOf(page, '.journey .map');
        for (const [i, { label }] of journey.items.entries()) {
          expect(await map(), 'la carte est éclairée trop tôt').toBe(0);
          const box = page.getByRole('checkbox', { name: label, exact: true });
          await act(page.locator(`label[for="step-${i + 1}"]`), box);
          await expect(box).toBeChecked();
        }
        expect(await map()).toBe(1);
      });

      test(`${path} — « non » insiste, « oui » accueille, et on peut recommencer (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const { questions, joined, again, undecided } = game.contact;
        // Une question à la fois, et la dernière n'a plus de « non ».
        for (const [i, text] of questions.entries()) {
          await expect(page.locator('.question > p').filter({ visible: true })).toHaveText([text]);
          const choices = page.locator('.question .choice').filter({ visible: true });
          const last = i === questions.length - 1;
          await expect(choices).toHaveText(last ? [game.contact.yes, game.contact.yes] : [game.contact.yes, game.contact.no]);
          await act(choices.last(), page.locator(last ? '#yes' : `#no-${i + 1}`));
        }
        await expect(page.getByText(joined)).toBeVisible();
        await expect(page.locator('.question').filter({ visible: true })).toHaveCount(0);

        await act(
          page.locator('label').filter({ hasText: again }),
          page.getByRole('radio', { name: undecided, exact: true }),
        );
        await expect(page.locator('.question > p').filter({ visible: true })).toHaveText([questions[0]]);
      });
    }
  }
});
