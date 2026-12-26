/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'univers « Japon » se découvre par gestes : plonger la toile, pousser un pan,
 * survoler une lanterne, changer de gare, écarter le rideau. Sans script, chaque geste
 * est une case cochée que la feuille de style lit : une règle qui ne s'applique plus
 * laisse du contenu hors d'atteinte sans que rien ne casse.
 *
 * Chaque geste est fait à la souris PUIS au clavier : ce ne sont pas les mêmes
 * éléments, la souris touche les étiquettes et le clavier les cases.
 */
import { test, expect, type Locator } from '@playwright/test';
import { homesOf, opacityOf } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { articlesByLang } from '../fixtures/pages.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const INPUTS = ['souris', 'clavier'] as const;

test.describe('Japon', () => {
  for (const { path, lang } of homesOf('japan')) {
    const { japan, journey, contact } = dict[lang];

    for (const input of INPUTS) {
      /** Le même geste : cliquer ce qu'on voit, ou cocher la case au clavier. */
      const act = (seen: Locator, box: Locator, key = 'Space') =>
        input === 'souris' ? seen.click() : box.press(key);

      test(`${path} — trois bains foncent la toile, puis une toile neuve (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const cloth = () =>
          page.locator('.piece.top').evaluate((el) => {
            const blue = getComputedStyle(el.querySelector('.blue')!);
            return blue.opacity === '0' ? 'écru' : blue.backgroundColor;
          });
        // Le bouton d'un bain fait ne sert plus qu'à nommer sa case.
        const button = page.locator('.bath:not(:has(:checked)) .button, .renew').filter({ visible: true });
        const raw = page.getByText(japan.opening.raw);
        const dyed = page.getByText(japan.opening.dyed);
        await expect(raw).toBeVisible();
        await expect(dyed).toBeHidden();

        const seen = [await cloth()];
        for (const bath of [1, 2, 3]) {
          // Un bain à la fois : le suivant n'apparaît qu'après le précédent.
          await expect(button).toHaveText(new RegExp(bath === 1 ? japan.opening.dip : japan.opening.again));
          await act(button, page.locator(`#bath-${bath}`));
          await expect(page.locator(`#bath-${bath}`)).toBeChecked();
          seen.push(await cloth());
        }
        expect(new Set(seen).size, `la toile n'a pas quatre couleurs : ${seen.join(', ')}`).toBe(4);
        await expect(dyed).toBeVisible();
        await expect(raw).toBeHidden();

        const renew = page.getByRole('button', { name: japan.opening.new });
        await expect(button).toHaveText([japan.opening.new]);
        await act(renew, renew, 'Enter');
        await expect(raw).toBeVisible();
        expect(await cloth()).toBe(seen[0]);
      });

      test(`${path} — chaque pan cache son outil, et le sien seul (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const shown = page.locator('.tool h3').filter({ visible: true });
        const tools = repos(lang);
        await expect(shown).toHaveText([tools[0].name]);
        for (const { name, description } of [4, 1, 6, 0, 7, 2, 5, 3].map((i) => tools[i])) {
          const box = page.getByRole('radio', { name, exact: true });
          await act(page.locator(`label[for="tool-${name}"]`), box);
          await expect(box).toBeChecked();
          await expect(shown).toHaveText([name]);
          await expect(page.locator('.inside').filter({ visible: true })).toContainText(description);
        }
      });

      test(`${path} — chaque lanterne se lit en grand, au milieu de la ruelle (${input})`, async ({ page }) => {
        test.slow(); // une lanterne par article : la durée monte avec eux
        await gotoStyled(page, path);
        const lanterns = page.locator('.lantern');
        const large = page.locator('.view').filter({ visible: true });
        const posts = articlesByLang(lang);
        await expect(lanterns).toHaveCount(posts.length);
        for (let i = 0; i < posts.length; i++) {
          const lantern = lanterns.nth(i);
          if (input === 'souris') await lantern.hover();
          else await lantern.focus();
          // L'espace insécable du français est posée au rendu : l'article ne l'écrit pas.
          const title = (await lantern.innerText()).trim().replaceAll('\u00a0', ' ');
          await expect(large.locator('.view-title')).toHaveText([title]);
          await expect(large).toContainText(posts.find((a) => a.title === title)!.excerpt);
        }
      });

      test(`${path} — de gare en gare, jusqu'au terminus et retour (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const sign = page.locator('.stop').filter({ visible: true });
        const labels = journey.items.map(({ label }) => label);
        const places = ['tokyo', 'osaka', 'nachi', 'okinawa'];
        /** Les lieux que l'on voit derrière chaque gare : la cascade de Nachi tombe au sud d'Osaka. */
        const behind = [[0], [1, 2], [3]];
        /** Le panneau affiché, son paysage, et ce qu'il annonce de chaque côté. */
        const expectAt = async (i: number) => {
          await expect(sign.locator('h3')).toHaveText([labels[i]]);
          for (const at of behind[i]) await expect(sign.locator('.far')).toContainText(japan.journey.places[at]);
          await expect(sign).toContainText(labels[i - 1] ?? japan.journey.start);
          await expect(sign).toContainText(labels[i + 1] ?? japan.journey.last);
          const inView = await page.evaluate(
            (ids) => ids.filter((id) => Math.abs(document.querySelector(`.place.${id}`)!.getBoundingClientRect().left) < 2),
            places,
          );
          expect(inView, 'le paysage ne suit pas le panneau').toEqual(behind[i].map((at) => places[at]));
        };
        /** Au clavier, une flèche suffit : les gares sont un groupe de boutons radio. */
        const go = (way: 'next' | 'previous', from: number) =>
          act(
            sign.locator('label').filter({ hasText: japan.journey[way] }),
            page.locator(`#stop-${from + 1}`),
            way === 'next' ? 'ArrowRight' : 'ArrowLeft',
          );
        await expectAt(1);
        await go('next', 1);
        await expectAt(2);
        await go('previous', 2);
        await expectAt(1);
        await go('previous', 1);
        await expectAt(0);
      });

      test(`${path} — le rideau s'écarte sur la carte, et se referme (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const label = page.locator('label[for="part"]');
        const box = page.locator('#part');
        const said = page.getByText(japan.contact.card);
        const card = page.locator('.addresses');
        // Les trois adresses restent sous le rideau : on n'a pas à deviner le geste.
        await expect(page.locator('.doorstep a')).toHaveCount(contact.items.length);
        await expect(said).toBeHidden();
        await expect(card).toBeHidden();

        await act(label, box);
        await expect(box).toBeChecked();
        await expect(label).toHaveText(new RegExp(japan.contact.close));
        await expect(said).toBeVisible();
        for (const { value } of contact.items) await expect(card).toContainText(value);
        expect(await opacityOf(page, '.addresses')).toBe(1);
        // Rien devant les adresses : ni la toile, ni les pouces, ni la plaquette.
        for (const { value } of contact.items) await card.getByText(value).click({ trial: true });

        await act(label, box);
        await expect(card).toBeHidden();
      });
    }
  }
});
