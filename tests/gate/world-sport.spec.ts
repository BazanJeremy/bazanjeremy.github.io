/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'univers « Sport » se découvre par gestes : tenir une planche à la barre, choisir le
 * membre qui frappe, montrer un sommet, avancer sur la carte, tendre la perche. Sans
 * script, chaque geste est une case cochée que la feuille de style lit : une règle qui ne
 * s'applique plus laisse du contenu hors d'atteinte sans que rien ne casse.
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

test.describe('Sport', () => {
  for (const { path, lang } of homesOf('sport')) {
    const { sport, journey, contact } = dict[lang];

    test(`${path} — la planche monte tant qu'on tient, et sa trace reste`, async ({ page }) => {
      await gotoStyled(page, path);
      const label = page.locator('label[for="hold"]');
      const order = page.locator('.order');
      const lift = () =>
        page.locator('.athlete').evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--lift')));
      const trail = () => opacityOf(page, '.lever .instants use');

      const dark = await trail();
      expect(await lift()).toBe(0);
      await expect(order).toContainText(sport.opening.hold);

      // Le milieu de la scène, là où il n'y a que le corps : on y va comme un visiteur.
      await label.scrollIntoViewIfNeeded();
      const zone = (await label.boundingBox())!;
      await page.mouse.move(zone.x + zone.width * 0.4, zone.y + zone.height * 0.3);
      await page.mouse.down();
      await expect(order).toHaveText(new RegExp(`^\\s*${sport.opening.holding}\\s*$`), { useInnerText: true });
      expect(await lift(), 'le corps ne monte pas').toBeCloseTo(90, 1);
      await expect(page.locator('#hold'), "rien n'est décidé avant de relâcher").not.toBeChecked();

      await page.mouse.up();
      await expect(page.locator('#hold')).toBeChecked();
      await expect(page.getByText(sport.opening.held)).toBeVisible();
      expect(await lift(), 'le corps ne redescend pas').toBeCloseTo(0, 1);
      expect(await trail(), "la trace s'éteint").toBeGreaterThan(dark * 3);

      await page.getByText(sport.opening.again).click();
      await expect(page.locator('#hold')).not.toBeChecked();
      expect(await trail()).toBeCloseTo(dark, 2);
    });

    test(`${path} — la planche se tient aussi au clavier`, async ({ page }) => {
      await gotoStyled(page, path);
      await page.locator('#hold').press('Space');
      await expect(page.getByText(sport.opening.held)).toBeVisible();
      await page.locator('#hold').press('Space');
      await expect(page.getByText(sport.opening.held)).toBeHidden();
    });

    // La case est cachée sur la carte, qui glisse : le navigateur défilait pour la montrer.
    test(`${path} — un clic au bord de l'écran ne déplace pas la page`, async ({ page }) => {
      await gotoStyled(page, path);
      for (const id of ['point-1', 'point-3', 'point-2']) {
        const label = page.locator(`label[for="${id}"]`);
        const before = await label.evaluate((el) => {
          scrollBy({ top: el.getBoundingClientRect().bottom - innerHeight + 4, behavior: 'instant' });
          return scrollY;
        });
        await label.click();
        await expect(page.locator(`#${id}`)).toBeChecked();
        expect(await page.evaluate(() => scrollY), id).toBe(before);
      }
    });

    test(`${path} — sous la crête, aucun mot d'un titre n'est coupé en deux`, async ({ page }) => {
      // Vu le 27.12 : à dix-sept sommets, « L'indépendance » laissait son « e » seul sur une ligne.
      for (const width of [1200, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        await gotoStyled(page, path);
        // Sous Linux, chaque lettre s'arrondit au pixel : la même largeur partout, sinon la CI mesure autre chose.
        await page.addStyleTag({ content: '.ridge { text-rendering: geometricPrecision }' });
        const split = await page.locator('.ridge a b').evaluateAll((titles) =>
          titles.flatMap(({ firstChild }) => {
            const range = document.createRange();
            return [...firstChild!.textContent!.matchAll(/[\p{L}’']+/gu)].flatMap(({ 0: word, index }) => {
              range.setStart(firstChild!, index);
              range.setEnd(firstChild!, index + word.length);
              return range.getClientRects().length > 1 ? [word] : [];
            });
          }),
        );
        expect(split, `coupé à ${width} px`).toEqual([]);
      }
    });

    for (const input of INPUTS) {
      /** Le même geste : cliquer ce qu'on voit, ou cocher la case au clavier. */
      const act = (seen: Locator, box: Locator, key = 'Space') =>
        input === 'souris' ? seen.click() : box.press(key);

      test(`${path} — chaque membre frappe pour son outil, et le sien seul (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const shown = page.locator('.tool h3').filter({ visible: true });
        const tools = repos(lang);
        await expect(shown).toHaveText([tools[0].name]);
        const strikes = new Set<string>();
        for (const { name, description } of [4, 1, 6, 0, 7, 2, 5, 3].map((i) => tools[i])) {
          const box = page.getByRole('radio', { name });
          await act(page.locator(`label[for="tool-${name}"]`), box);
          await expect(box).toBeChecked();
          await expect(shown).toHaveText([name]);
          await expect(page.locator('.card').filter({ visible: true })).toContainText(description);
          const drawing = page.locator('.strike .landed').filter({ visible: true });
          await expect(drawing).toHaveCount(1);
          strikes.add((await drawing.getAttribute('href'))!);
        }
        expect(strikes.size, 'deux outils partagent le même coup').toBe(tools.length);
      });

      test(`${path} — chaque sommet montre son article dans le ciel (${input})`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoStyled(page, path);
        const links = page.locator('.ridge a');
        const inTheSky = page.locator('.view').filter({ visible: true });
        const posts = articlesByLang(lang);
        const colours = () =>
          page.locator('.summit').evaluateAll((all) => all.map((el) => getComputedStyle(el.querySelector('path')!).fill));
        const [lit, shade] = await colours();
        expect(lit, "le premier sommet n'est pas au soleil").not.toBe(shade);

        await expect(links).toHaveCount(posts.length);
        for (let i = 0; i < posts.length; i++) {
          const link = links.nth(i);
          if (input === 'souris') await link.hover();
          else await link.focus();
          // L'espace insécable du français est posée au rendu : l'article ne l'écrit pas.
          const title = (await link.locator('b').innerText()).trim().replaceAll('\u00a0', ' ');
          await expect(inTheSky.locator('.view-title')).toHaveText([title]);
          await expect(inTheSky).toContainText(posts.find((a) => a.title === title)!.excerpt);
          expect(
            (await colours()).flatMap((fill, k) => (fill === lit ? [k] : [])),
            `« ${title} » n'est pas le seul sommet éclairé`,
          ).toEqual([i]);
        }
      });

      test(`${path} — d'un point à l'autre, la carte suit (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const story = page.locator('.story').filter({ visible: true });
        const labels = journey.items.map(({ label }) => label);
        /** Ce qu'on lit, ce qui est déjà parcouru, et le point à sa place sur la carte. */
        const expectAt = async (i: number) => {
          await expect(story.locator('h3')).toHaveText([labels[i]]);
          await expect(story).toContainText(journey.items[i].text);
          const walked = await page
            .locator('.behind')
            .evaluateAll((legs) => legs.map((leg) => parseFloat(getComputedStyle(leg).strokeDashoffset) === 0));
          expect(walked, 'le tracé ne va pas jusqu’au point').toEqual([i > 0, i > 1]);
          const apart = await page.evaluate((k) => {
            const legs = [...document.querySelectorAll<SVGPathElement>('.behind')];
            const leg = legs[Math.max(0, k - 1)];
            const end = leg.getPointAtLength(k ? leg.getTotalLength() : 0).matrixTransform(leg.getScreenCTM()!);
            const point = document.querySelectorAll('.point')[k];
            const dot = parseFloat(getComputedStyle(point.querySelector('label')!, '::before').width);
            const label = point.querySelector('label')!.getBoundingClientRect();
            const top = label.top + parseFloat(getComputedStyle(point.querySelector('label')!).paddingTop);
            return Math.hypot(label.left + dot / 2 - end.x, top + dot / 2 - end.y);
          }, i);
          expect(apart, "le point n'est pas au bout du tracé").toBeLessThan(3);
        };
        /** Au clavier, une flèche suffit : les points sont un groupe de boutons radio. */
        const go = (to: number, from: number) =>
          act(
            page.locator(`label[for="point-${to + 1}"]`),
            page.locator(`#point-${from + 1}`),
            to > from ? 'ArrowRight' : 'ArrowLeft',
          );
        await expectAt(1);
        await go(2, 1);
        await expectAt(2);
        await go(1, 2);
        await expectAt(1);
        await go(0, 1);
        await expectAt(0);
      });

      test(`${path} — la perche se tend, le corps la saisit (${input})`, async ({ page }) => {
        await gotoStyled(page, path);
        const label = page.locator('label[for="bar"]');
        const caught = page.getByText(sport.contact.caught);
        /** Laquelle des trois figures est là. */
        const posture = async () => {
          const seen: string[] = [];
          for (const name of ['standing', 'crouched', 'end']) {
            if ((await opacityOf(page, `.jump .${name}`)) === 1) seen.push(name);
          }
          return seen;
        };
        expect(await posture()).toEqual(['standing']);
        await expect(caught).toBeHidden();

        if (input === 'souris') {
          await label.hover();
          await page.mouse.down();
          await expect(page.getByText(sport.contact.release)).toBeVisible();
          expect(await posture(), 'les jambes ne plient pas').toEqual(['crouched']);
          await page.mouse.up();
        } else {
          await page.locator('#bar').press('Space');
        }
        await expect(page.locator('#bar')).toBeChecked();
        await expect(caught).toBeVisible();
        expect(await posture()).toEqual(['end']);

        // Toute la section sert de poignée : les adresses doivent rester au-dessus d'elle.
        for (const { value } of contact.items) {
          await page.locator('.addresses').getByText(value).click({ trial: true });
        }
        await act(label, page.locator('#bar'));
        expect(await posture()).toEqual(['standing']);
      });
    }
  }
});
