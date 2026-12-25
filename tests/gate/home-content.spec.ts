/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * L'accueil met en scène des textes tenus dans `src/i18n/*.json`. Un outil, un
 * chiffre ou un contact que la mise en scène oublie ne casse rien au build : la
 * page est belle, et il manque quelque chose. Les articles, eux, sont comptés
 * dans `post-cards`.
 */
import { test, expect } from '@playwright/test';
import { homes } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

/** Le titre écrit le nombre d'outils en lettres : il ne suit pas tout seul. */
const EIGHT = { fr: 'Huit', en: 'Eight' } as const;

const text = (els: Element[]) => els.map((el) => el.textContent?.replace(/\s+/g, ' ').trim());

test.describe("Contenu de l'accueil", () => {
  for (const { path, lang } of homes) {
    const d = dict[lang];

    test(`${path} — un seul h1, et des titres sans saut de niveau`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toHaveText([d.hero.name]);

      const levels = await page
        .locator('h1, h2, h3, h4, h5, h6')
        .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
      const jumps = levels.filter((level, i) => i > 0 && level - levels[i - 1] > 1);
      expect(jumps, `niveaux lus : ${levels.join(' ')}`).toEqual([]);
    });

    test(`${path} — chaque outil avec sa description, ses notes et son dépôt`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const shown = await page.locator('.tool').evaluateAll((tools) =>
        tools.map((tool) => ({
          name: tool.querySelector('h3')?.textContent,
          description: tool.querySelector('.family + p')?.textContent,
          url: tool.querySelector('a')?.getAttribute('href'),
          notes: [...tool.querySelectorAll('.notes span')].map((note) => note.textContent?.trim()),
        })),
      );
      const wanted = repos(lang).map(({ name, description, url }) => ({
        name,
        description,
        url,
        notes: d.xray.tools.notes[name],
      }));
      expect(shown).toEqual(wanted);

      expect(wanted, "le nombre d'outils a changé : le titre l'écrit en lettres").toHaveLength(8);
      expect(d.xray.tools.heading).toContain(EIGHT[lang]);
    });

    test(`${path} — le parcours, les chiffres, le matériel et les contacts`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const clean = (values: readonly string[]) => values.map((v) => v.replace(/\s+/g, ' ').trim());

      const question = page.locator('.question');
      expect(await question.locator('h3').evaluateAll(text)).toEqual(
        clean(d.journey.items.map((item) => item.label)),
      );
      expect(await question.locator('h3 + p').evaluateAll(text)).toEqual(
        clean(d.journey.items.map((item) => item.text)),
      );
      expect(await page.locator('.declared dt').evaluateAll(text)).toEqual(
        clean(d.proofs.items.map((proof) => proof.value)),
      );
      expect(await page.locator('.declared dd').evaluateAll(text)).toEqual(
        clean(d.proofs.items.map((proof) => proof.text)),
      );
      expect(await page.locator('.declared li').evaluateAll(text)).toEqual(clean(d.stack.items));

      const contacts = await page
        .locator('.addresses a')
        .evaluateAll((els) => els.map((el) => `${el.querySelector('b')?.textContent} → ${el.getAttribute('href')}`));
      expect(contacts.sort()).toEqual(d.contact.items.map(({ value, href }) => `${value} → ${href}`).sort());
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

    test(`${path} — en couleurs forcées, aucun texte n'est fondu dans son fond`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await gotoStyled(page, path);
      const forced = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
      test.skip(!forced, 'ce navigateur ne sait pas simuler les couleurs forcées');

      // Sur un fond noir imposé, un texte en `multiply` devient noir lui aussi.
      const blended = await page.locator('body *').evaluateAll((els) =>
        els
          .filter((el) => [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim()))
          .filter((el) => {
            for (let at: Element | null = el; at; at = at.parentElement) {
              if (getComputedStyle(at).mixBlendMode !== 'normal') return true;
            }
            return false;
          })
          .map((el) => el.textContent?.trim()),
      );
      expect(blended).toEqual([]);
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
