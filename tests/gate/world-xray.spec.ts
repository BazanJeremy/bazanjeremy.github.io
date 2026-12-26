/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'univers « Rayons X » se découvre par gestes : passer le sac au scanner, choisir un
 * outil, tamponner, pousser une porte. Sans script, chaque geste est une case cochée que
 * la feuille de style lit, et le contenu qu'il révèle existe déjà, masqué. Une
 * règle qui ne s'applique plus laisse donc ce contenu hors d'atteinte sans que
 * rien ne casse.
 *
 * Chaque geste est fait à la souris PUIS au clavier : ce ne sont pas les mêmes
 * éléments, la souris touche les étiquettes et le clavier les cases.
 */
import { test, expect, type Locator } from '@playwright/test';
import { homesOf, opacityOf } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { worldPaths } from '../fixtures/pages.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const INPUTS = ['souris', 'clavier'] as const;

test.describe('Rayons X', () => {
  for (const { path, lang } of homesOf('xray')) {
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

      test(`${path} — les objets du sac mènent aux autres univers (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const doors = page.locator('.finds a');
        const others = [worldPaths.guitar, worldPaths.sport, worldPaths.sport, worldPaths.japan, worldPaths.game, worldPaths.sport];
        const expected = others.map((paths) => paths[lang === 'fr' ? 0 : 1]);
        await expect(doors).toHaveCount(expected.length);
        for (const door of await doors.all()) await expect(door, 'ouverte avant le passage').toBeHidden();

        await act(page.locator('.hold'), page.locator('#scan'));
        // Sous Linux, chaque lettre occupe un nombre entier de pixels : le même texte y est plus large
        // qu'ici, jusqu'à un demi-pixel par lettre. Sans cette marge, vert sur un poste et rouge en ligne.
        await page.addStyleTag({ content: '.find-label { letter-spacing: 0.5px; }' });
        // Du grand écran au plus petit téléphone, debout ou couché : l'image est rognée, les étiquettes serrées.
        for (const [width, height] of [[1280, 800], [1366, 640], [768, 1024], [740, 360], [640, 400], [390, 844], [375, 667], [320, 568]]) {
          await page.setViewportSize({ width, height });
          for (const [i, door] of (await doors.all()).entries()) {
            await expect(door).toBeVisible();
            await expect(door).toHaveAttribute('href', expected[i]);
            await door.click({ trial: true });
          }
          const labels = await page.locator('.find-label').evaluateAll((els) =>
            els.map((el) => {
              const { left, top, right, bottom } = el.getBoundingClientRect();
              return { name: el.textContent?.trim().split(' ')[0], left, top, right, bottom };
            }),
          );
          const bug = await page.locator('.bug ellipse').evaluate((el) => {
            const { left, top, right, bottom } = el.getBoundingClientRect();
            return { name: 'le bug', left, top, right, bottom };
          });
          const all = [...labels, bug];
          const covered = all.flatMap((a, i) =>
            all.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).map((b) => `${a.name} et ${b.name}`),
          );
          expect(covered, `se recouvrent à ${width}x${height}`).toEqual([]);
          expect(labels.filter(({ left, right }) => left < 0 || right > width), `coupées à ${width}x${height}`).toEqual([]);
        }
        await act(doors.first(), doors.first(), 'Enter');
        await expect(page).toHaveURL(new RegExp(`${expected[0]}$`));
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

    test(`${path} — les notes de chaque outil`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const notes = await page
        .locator('.tool')
        .evaluateAll((tools) =>
          tools.map((tool) => [...tool.querySelectorAll('.notes span')].map((note) => note.textContent?.trim())),
        );
      expect(notes).toEqual(repos(lang).map(({ name }) => xray.tools.notes[name]));
    });

    test(`${path} — les étiquettes de chaque outil tiennent dans l'écran`, async ({ page }) => {
      await gotoStyled(page, path);
      const lost: string[] = [];
      // Des fenêtres hautes : le dessin suit la hauteur, et pousse ses étiquettes.
      for (const [width, height] of [[1120, 800], [1280, 1300], [1920, 1200]]) {
        await page.setViewportSize({ width, height });
        for (const { name } of repos(lang)) {
          await page.locator(`#tool-${name}`).press('Space');
          const out = await page.locator('.notes span').evaluateAll((notes) =>
            notes
              .filter((note) => note.checkVisibility({ visibilityProperty: true }))
              .filter((note) => {
                const { left, right } = note.getBoundingClientRect();
                return left < 0 || right > document.documentElement.clientWidth;
              })
              .map((note) => note.textContent),
          );
          lost.push(...out.map((text) => `${width}x${height} ${name} : ${text}`));
        }
      }
      expect(lost).toEqual([]);
    });

    test(`${path} — un texte espacé par le visiteur reste atteignable derrière la porte`, async ({ page }) => {
      await gotoStyled(page, path);
      // Les espacements que le critère WCAG 1.4.12 demande de supporter.
      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
          p { margin-bottom: 2em !important; }`,
      });
      await page.locator('#door').press('Space');
      for (const part of ['b', 'a', 'button']) {
        const seen = page.locator(`.answer ${part}`);
        await seen.scrollIntoViewIfNeeded();
        const cut = await seen.evaluate((el) => {
          const [text, zone] = [el, el.closest('.lanes') as Element].map((e) => e.getBoundingClientRect());
          return Math.round(Math.max(zone.top - text.top, text.bottom - zone.bottom, text.right - zone.right));
        });
        // Marge : 1 px mesuré sur Firefox, sans doute l'arrondi du défilement. Le défaut en faisait 120.
        expect(cut, `« ${await seen.textContent()} » coupé, en pixels`).toBeLessThanOrEqual(2);
      }
    });
  }
});
