/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Un site qui fait du bruit sans qu'on le lui demande se ferme aussitôt. Les bruitages sont
 * donc coupés à la première visite, ne suivent que des clics, et se taisent dès qu'on le
 * veut. Rien de tout cela ne se voit : un son de trop, ou un bouton qui ment, ne ferait
 * rougir aucun autre test.
 *
 * Chaque test fait de vrais gestes, et écoute le navigateur (`helpers/heard`). Un silence ne
 * se prouve pas par une attente : un autre geste sonne après lui, et un bruit de trop serait
 * écrit avant le sien.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { homes } from '../fixtures/home.ts';
import { dict } from '../fixtures/i18n.ts';
import type { Locale } from '../fixtures/pages.ts';
import { homesWithSound, type Sound, type SoundHome } from '../fixtures/sound.ts';
import { gotoStyled, waitForStyle } from '../fixtures/styled-page.ts';
import { listen, type Heard, type State } from '../helpers/heard.ts';

const buttonOf = (page: Page, lang: Locale) =>
  page.getByRole('button', { name: dict[lang].worlds.sound, exact: true });

/** Ouvre la page, l'oreille posée, et allume le son. */
const openWithSound = async (page: Page, home: SoundHome) => {
  const heard = await listen(page, home);
  await gotoStyled(page, home.path);
  await buttonOf(page, home.lang).click();
  return heard;
};

/** Le WebKit de Playwright ne joue aucun son sous Windows. */
const needSpeakers = async (page: Page) =>
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'ce navigateur ne joue aucun son ici');

const names = (heard: readonly Heard[]) => heard.map(([name]) => name);
/** Ce qui s'entend est noté dans Node : le relire souvent ne ralentit pas la page. */
const soon = (read: () => unknown, message?: string) =>
  expect.poll(read, { message, intervals: [20], timeout: 10_000 });

/** Un geste qui sonne à coup sûr : une case déjà cochée se décoche d'abord, en silence. */
const ring = async (page: Page, { seen, box, again }: Sound) => {
  if (!again && (await page.locator(box).first().isChecked())) await page.locator(seen).first().click();
  await page.locator(seen).first().click();
};

test.describe('Le son', () => {
  for (const home of homesWithSound) {
    const { path, altPath, lang, sounds } = home;
    const [first, second] = sounds;

    test(`${path} — à la première visite, tout est muet et rien n'est calculé`, async ({ page }) => {
      const heard = await listen(page, home);
      await gotoStyled(page, path);
      const button = buttonOf(page, lang);
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      for (const { seen } of sounds) await page.locator(seen).first().click();
      expect(page.workers().length, 'des sons se calculent sans avoir été demandés').toBe(0);

      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => page.workers().length).toBe(1);
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
    });

    for (const input of ['souris', 'clavier', 'doigt'] as const) {
      test.describe(() => {
        test.use({ hasTouch: input === 'doigt' });

        test(`${path} — chaque geste a son bruitage ; refait, il se tait ou resonne (${input})`, async ({ page }) => {
          await needSpeakers(page);
          test.slow(); // une vingtaine de gestes, et chacun attend son bruitage
          const heard = await listen(page, home);
          await gotoStyled(page, path);
          const act = (seen: Locator, box: Locator) =>
            input === 'souris' ? seen.click() : input === 'doigt' ? seen.tap() : box.press('Space');
          await act(buttonOf(page, lang), buttonOf(page, lang));

          const expected: string[] = [];
          /** Tout ce qui a sonné depuis le début, et où en est le dernier son. */
          const isHeard = (state: State, gesture: string) =>
            soon(() => [names(heard), heard.at(-1)?.[1]], gesture).toEqual([expected, state]);

          for (const { name, seen, box } of sounds) {
            // Une famille de cases, comme les huit outils : la première et la dernière.
            for (const n of new Set([0, (await page.locator(box).count()) - 1])) {
              await act(page.locator(seen).nth(n), page.locator(box).nth(n));
              expected.push(name);
              await isHeard('joue', name);
            }
          }
          // À rebours : la corde de sol ne s'atteint qu'une fois accordée.
          for (const { name, seen, box, again } of [...sounds].reverse()) {
            const one = page.locator(box).first();
            const radio = (await one.getAttribute('type')) === 'radio';
            // Un bouton radio ne se défait pas ; au clavier, une flèche en choisit un autre.
            if (radio && input !== 'clavier') continue;
            await (radio ? one.press('ArrowDown') : act(page.locator(seen).first(), one));
            if (radio || again) expected.push(name);
            await isHeard(radio || again ? 'joue' : 'coupé', `${name}, refait`);
          }
        });
      });
    }

    test(`${path} — un nouveau son coupe le précédent, et le bouton coupe tout`, async ({ page }) => {
      await needSpeakers(page);
      const heard = await openWithSound(page, home);
      await ring(page, first);
      await soon(() => heard).toEqual([[first.name, 'joue']]);
      await ring(page, second);
      await soon(() => heard).toEqual([[first.name, 'coupé'], [second.name, 'joue']]);

      const cut = [[first.name, 'coupé'], [second.name, 'coupé']];
      await buttonOf(page, lang).click();
      await soon(() => heard).toEqual(cut);
      for (const sound of [first, second]) await ring(page, sound);
      await buttonOf(page, lang).click();
      await ring(page, first);
      await soon(() => heard, 'un geste a sonné, bouton coupé').toEqual([...cut, [first.name, 'joue']]);
    });

    const song = sounds.find(({ box }) => box === '#play');
    for (const input of song ? (['souris', 'clavier'] as const) : []) {
      test(`${path} — tenu, le morceau s'arrête au lâcher ; d'un clic, il va à sa fin (${input})`, async ({ page }) => {
        await needSpeakers(page);
        // L'horloge de la page s'arrête, et date aussi les gestes : c'est le test qui dit combien
        // dure un appui, pas la lenteur de la machine. La musique, elle, avance vraiment.
        await page.clock.install();
        const heard = await openWithSound(page, home);
        await page.clock.pauseAt(Date.now() + 60_000);
        const { name, seen, box } = song!;
        const mouse = input === 'souris';
        /** Appuie, attend d'entendre le morceau, et le tient encore un peu. */
        const hold = async (ms: number) => {
          await (mouse ? page.locator(seen).hover() : page.locator(box).focus());
          await (mouse ? page.mouse.down() : page.keyboard.down('Space'));
          await soon(() => heard.at(-1)).toEqual([name, 'joue']);
          await page.clock.runFor(ms);
        };
        const letGo = () => (mouse ? page.mouse.up() : page.keyboard.up('Space'));

        await hold(400);
        await letGo();
        await soon(() => heard).toEqual([[name, 'coupé']]);
        await expect(page.locator(box)).toBeChecked();
        await page.locator(seen).click();

        // Lâché ailleurs, le geste est abandonné.
        await hold(0);
        await (mouse ? page.mouse.move(1, 1) : page.keyboard.press('Tab'));
        await letGo();
        await soon(() => heard).toEqual([[name, 'coupé'], [name, 'coupé']]);
        await expect(page.locator(box)).not.toBeChecked();

        await hold(200);
        await letGo();
        // Le lecteur a répondu : la voie de secours, qui attend 2,5 s, ne doit plus partir.
        await page.clock.runFor(5000);
        await soon(() => heard).toEqual([[name, 'coupé'], [name, 'coupé'], [name, 'fini']]);
      });
    }

    test(`${path} — survoler ce qui sonne ne sonne pas`, async ({ page }) => {
      const heard = await openWithSound(page, home);
      const labels = page.locator(sounds.map(({ seen }) => seen).join());
      // `force` : la corde de sol passe sous une autre étiquette tant qu'elle est désaccordée.
      for (const label of await labels.all()) await label.hover({ force: true });
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
    });

    test(`${path} — allumé ou coupé, le son le reste d'une page à l'autre`, async ({ page }) => {
      test.slow(); // cinq pages, et les sons se recalculent à chacune
      const heard = await openWithSound(page, home);
      const expected: string[] = [];
      /** Le bouton est allumé, et il dit vrai : un geste sonne. */
      const isOn = async (where: string, there = lang) => {
        await waitForStyle(page);
        await expect(buttonOf(page, there), where).toHaveAttribute('aria-pressed', 'true');
        await ring(page, first);
        expected.push(first.name);
        await soon(() => names(heard), where).toEqual(expected);
      };

      const other = lang === 'fr' ? 'en' : 'fr';
      await page.locator(`header a[hreflang="${other}"]`).click();
      await page.waitForURL(({ pathname }) => pathname === altPath);
      await isOn("dans l'autre langue", other);
      await page.goBack();
      await isOn('au retour');
      await page.reload();
      await isOn('page rechargée');
      const mute = homes.find((h) => h.lang === lang && !homesWithSound.some((s) => s.path === h.path));
      if (mute) {
        await gotoStyled(page, mute.path);
        await expect(buttonOf(page, lang), 'un bouton dans un univers sans son').toHaveCount(0);
        await gotoStyled(page, path);
        await isOn('après un univers sans son');
      }

      await buttonOf(page, lang).click();
      await page.reload();
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'false');
    });

    test(`${path} — stockage refusé : le bouton marche quand même, et sans erreur`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await page.addInitScript(() => {
        const get = () => {
          throw new DOMException('refusé', 'SecurityError');
        };
        Object.defineProperty(window, 'localStorage', { get });
      });
      const heard = await openWithSound(page, home);
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'true');
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
      await buttonOf(page, lang).click();
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'false');
      expect(errors).toEqual([]);
    });

    test(`${path} — lecteur refusé : le son sort par Web Audio, une seule fois`, async ({ page }) => {
      await needSpeakers(page);
      await page.addInitScript(() => {
        HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('refusé', 'NotAllowedError'));
      });
      await page.clock.install();
      const heard = await openWithSound(page, home);
      await ring(page, first);
      await soon(() => heard).toEqual([[first.name, 'joue']]);
      await page.clock.runFor(5000);
      await ring(page, second);
      await soon(() => heard).toEqual([[first.name, 'coupé'], [second.name, 'joue']]);
      await soon(() => heard).toEqual([[first.name, 'coupé'], [second.name, 'fini']]);
    });

    test.describe(() => {
      test.use({ javaScriptEnabled: false });

      test(`${path} — sans script, pas de bouton, et chaque geste marche`, async ({ page }) => {
        await gotoStyled(page, path);
        await expect(buttonOf(page, lang)).toHaveCount(0);
        for (const { name, seen, box } of sounds) {
          await page.locator(seen).first().click();
          await expect(page.locator(box).first(), name).toBeChecked();
        }
      });
    });
  }
});
