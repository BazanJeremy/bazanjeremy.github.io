/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'accueil se découvre par gestes : passer le sac au scanner, choisir un outil,
 * tamponner, pousser une porte. Sans script, chaque geste est une case cochée que
 * la feuille de style lit, et le contenu qu'il révèle existe déjà, masqué. Une
 * règle qui ne s'applique plus laisse donc ce contenu hors d'atteinte sans que
 * rien ne casse.
 *
 * Chaque geste est fait à la souris PUIS au clavier : ce ne sont pas les mêmes
 * éléments, la souris touche les étiquettes et le clavier les cases.
 */
import { test, expect, type Locator } from '@playwright/test';
import { homes, opacityOf } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const INPUTS = ['souris', 'clavier'] as const;

test.describe("Les gestes de l'accueil", () => {
  for (const { path, lang } of homes) {
    const { hero, xray, contact } = dict[lang];
    const { bag, journey, contact: door } = xray;

    for (const input of INPUTS) {
      /** Le même geste : cliquer ce qu'on voit, ou cocher la case au clavier. */
      const act = (seen: Locator, box: Locator, key = 'Space') =>
        input === 'souris' ? seen.click() : box.press(key);

      test(`${path} — le sac : scanner, trouver le bug, refermer (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        // Les noms viennent de ce qui est écrit : un visiteur qui dicte le lit à l'écran.
        const scan = page.getByRole('checkbox', { name: bag.hold, exact: true });
        const bug = page.getByRole('checkbox', { name: bag.show_me, exact: true });
        const thesis = page.getByText(hero.thesis);

        await expect(page.locator('.result')).toBeHidden();
        expect(await opacityOf(page, '.find-label'), 'le sac est déjà ouvert').toBe(0);

        await act(page.locator('.hold'), scan);
        await expect(page.getByText(bag.verdict)).toBeVisible();
        expect(await opacityOf(page, '.find-label'), 'un objet reconnu reste masqué').toBe(1);
        await expect(page.locator('.find-label')).toHaveCount(Object.keys(bag.objects).length);
        await expect(thesis, 'la phrase est la récompense').toBeHidden();

        await act(page.locator('.bug-target'), bug);
        await expect(page.getByText(bag.found)).toBeVisible();
        expect(await opacityOf(page, '.bug-label')).toBe(1);
        await expect(thesis).toBeVisible();

        const close = page.getByRole('button', { name: bag.close });
        await act(close, close, 'Enter');
        await expect(page.locator('.result')).toBeHidden();
        await expect(scan).not.toBeChecked();
        await expect(bug).toHaveCount(0); // masqué, donc absent pour un lecteur d'écran
      });

      test(`${path} — un bac, un outil, et rien d'autre ne bouge (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const trays = page.locator('label.tray');
        const places = () =>
          trays.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top + scrollY)));
        const names = repos(lang).map(({ name }) => name);

        await page.getByRole('radio', { name: names[0], exact: true }).press('Space');
        const before = await places();

        for (const [i, name] of names.entries()) {
          if (i > 0) await act(trays.nth(i), page.getByRole('radio', { name: names[i - 1], exact: true }), 'ArrowRight');
          await expect(page.getByRole('radio', { name, exact: true })).toBeChecked();
          await expect(page.locator('.tool h3').filter({ visible: true })).toHaveText([name]);
          expect(await opacityOf(page, 'input[name="tool"]:checked ~ .tool .notes')).toBe(1);
          // Seul le bac choisi se soulève. Le premier l'était à la mesure de départ.
          const others = (tops: number[]) => tops.filter((_, k) => k > 0 && k !== i);
          expect(others(await places()), 'les autres bacs bougent').toEqual(others(before));
        }
      });

      test(`${path} — trois tampons complètent la déclaration (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const done = page.getByText(journey.done);
        const boxes = journey.questions.map((question) =>
          page.getByRole('checkbox', { name: `${journey.stamp} (${question})`, exact: true }),
        );
        // Le premier est déjà posé : il montre quoi faire des deux autres.
        await expect(boxes[0]).toBeChecked();
        await expect(done).toBeHidden();

        for (const [i, box] of boxes.entries()) {
          if (i === 0) continue;
          await expect(done, 'déclarée complète trop tôt').toBeHidden();
          await act(page.locator('.question label').nth(i), box);
          await expect(box).toBeChecked();
          expect(await opacityOf(page, `.question:nth-child(${i + 1}) .stamp`)).toBe(1);
        }
        await expect(done).toBeVisible();
      });

      test(`${path} — la porte s'ouvre sur l'adresse, et se referme (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const push = page.getByRole('checkbox', { name: new RegExp(`${door.red}.*${door.hold}`, 's') });
        const answer = page.locator('.answer');
        await expect(answer).toBeHidden();

        await act(page.locator('.lane.red'), push);
        expect(await opacityOf(page, '.answer')).toBe(1);
        await expect(answer.getByText(door.looking)).toBeVisible();
        const mail = contact.items.find(({ href }) => href.startsWith('mailto:'));
        await expect(answer.getByRole('link', { name: door.write })).toHaveAttribute('href', mail?.href ?? '');

        const back = page.getByRole('button', { name: door.back });
        await act(back, back, 'Enter');
        await expect(answer).toBeHidden();
        await expect(push).not.toBeChecked();
      });
    }

    test(`${path} — au clavier, l'écran suit jusqu'à ce qu'on va activer`, async ({ page }) => {
      await gotoStyled(page, path);
      // La case est invisible : c'est son étiquette qu'il faut avoir sous les yeux.
      const stops = [
        ['input[name="tool"]:checked', 'input[name="tool"]:checked + label'],
        ...journey.questions.map((_, i) => [`#stamp-${i + 1}`, `.question:nth-child(${i + 1}) label`]),
        ['#door', '.lane-hint'],
      ];
      for (const [box, seen] of stops) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.locator(box).focus();
        await expect(page.locator(seen), `${box} choisi, mais hors de l'écran`).toBeInViewport({ ratio: 0.95 });
      }
    });
  }
});
