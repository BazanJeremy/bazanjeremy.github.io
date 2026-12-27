/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Un site qui fait du bruit sans qu'on le lui demande se ferme aussitôt. Les bruitages sont
 * donc coupés à la première visite, ne suivent que des clics, et se taisent dès qu'on le
 * veut. Rien de cela ne se voit : un son de trop ne ferait rougir aucun autre test.
 *
 * Chaque test fait de vrais gestes, et écoute le navigateur (`helpers/heard`). Un silence ne
 * se prouve pas par une attente : un autre geste sonne après lui, et un bruit de trop serait
 * écrit avant le sien.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { dict } from '../fixtures/i18n.ts';
import { pages, type Locale } from '../fixtures/pages.ts';
import { homesWithSound, type Sound, type SoundHome } from '../fixtures/sound.ts';
import { gotoStyled, waitForStyle } from '../fixtures/styled-page.ts';
import { breakPlayer, letPlay, listen, names, needAudioClock, needSpeakers, soon, type State } from '../helpers/heard.ts';

const buttonOf = (page: Page, lang: Locale) =>
  page.getByRole('button', { name: dict[lang].worlds.sound, exact: true });

/**
 * La page, l'oreille posée et l'horloge arrêtée. Cette horloge date aussi les gestes : sur une
 * machine lente, un clic durerait assez pour passer pour un appui tenu. La musique, elle, avance.
 */
const openHome = async (page: Page, home: SoundHome, ...others: readonly SoundHome[]) => {
  const heard = await listen(page, home, ...others);
  await page.clock.install();
  await gotoStyled(page, home.path);
  await page.clock.pauseAt(Date.now() + 60_000);
  return heard;
};

/**
 * Un geste qui sonne à coup sûr : une case déjà cochée se décoche d'abord, en silence. Un
 * bouton radio sonne du premier coup, même déjà choisi.
 */
const ring = async (page: Page, { seen, box, redo }: Sound) => {
  const one = page.locator(box).first();
  const undoes = redo !== 'sonne' && (await one.getAttribute('type')) === 'checkbox';
  if (undoes && (await one.isChecked())) await page.locator(seen).first().click();
  await page.locator(seen).first().click();
};

/** Deux gestes qu'on peut refaire à la souris autant de fois qu'on veut. */
const twoOf = ({ sounds }: SoundHome) => sounds.filter(({ redo }) => !redo || redo === 'sonne');

/** Une flèche choisit la case voisine. Au bout du groupe, Safari ne revient pas au début : on repart en arrière. */
const arrowFrom = (radio: Locator) =>
  radio.evaluate((one: HTMLInputElement) =>
    [...document.getElementsByName(one.name)].at(-1) === one ? 'ArrowUp' : 'ArrowDown',
  );

/** Au clavier, une flèche choisit une autre case du groupe : elle a son propre son, ou celui de toutes. */
const nameAfterArrow = async (page: Page, sounds: readonly Sound[], name: string) => {
  const boxes = sounds.map(({ box }) => box);
  const i = await page.locator(':focus').evaluate((box, all) => all.findIndex((one) => box.matches(one)), boxes);
  return sounds[i]?.name ?? name;
};

test.describe('Le son', () => {
  for (const home of homesWithSound) {
    const { path, altPath, lang, sounds } = home;
    const [first, second] = twoOf(home);

    test(`${path} — à la première visite, tout est muet et rien n'est calculé`, async ({ page }) => {
      let workers = 0;
      page.on('worker', () => workers++);
      const heard = await openHome(page, home);
      const button = buttonOf(page, lang);
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      for (const { seen } of sounds) await page.locator(seen).first().click();
      expect(workers, 'des sons se calculent sans avoir été demandés').toBe(0);
      const boxes = sounds.map(({ box }) => box).join();
      const silent = page.locator(`input[id^="tool-"]:not(:is(${boxes}))`);
      await expect(silent, 'un outil de la page n\'a pas de son').toHaveCount(0);

      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await soon(() => workers).toBe(1);
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
    });

    for (const input of ['souris', 'clavier', 'doigt'] as const) {
      test.describe(() => {
        test.use({ hasTouch: input === 'doigt' });

        test(`${path} — chaque geste a son bruitage ; refait, il se tait ou resonne (${input})`, async ({ page }) => {
          await needSpeakers(page);
          test.slow(); // une vingtaine de gestes, et chacun attend son bruitage
          const heard = await openHome(page, home);
          // Un vrai clic dure : un son parti à l'appui, puis relancé au lâcher, s'entendrait deux fois.
          const act = (seen: Locator, box: Locator) =>
            input === 'souris' ? seen.click({ delay: 50 }) : input === 'doigt' ? seen.tap() : box.press('Space', { delay: 50 });
          await act(buttonOf(page, lang), buttonOf(page, lang));

          const expected: string[] = [];
          /** Tout ce qui a sonné depuis le début, et où en est le dernier son. */
          const isHeard = (state: State, gesture: string) =>
            soon(() => [names(heard), heard.at(-1)?.[1]], gesture).toEqual([expected, state]);

          for (const { name, seen, box } of sounds) {
            // Une famille de cases, comme les huit outils : la première et la dernière.
            for (const n of new Set([0, (await page.locator(box).count()) - 1])) {
              const one = page.locator(box).nth(n);
              // Déjà choisi à l'ouverture, un bouton radio ne répond pas à la barre d'espace.
              if (input === 'clavier' && (await one.and(page.locator('[type="radio"]:checked')).count())) continue;
              await act(page.locator(seen).nth(n), one);
              expected.push(name);
              await isHeard('joue', name);
            }
          }
          // À rebours : la corde de sol ne s'atteint qu'une fois accordée.
          for (const { name, seen, box, redo } of [...sounds].reverse()) {
            if (redo === 'non' || (redo === 'clavier' && input !== 'clavier')) continue;
            const one = page.locator(box).first();
            const radio = (await one.getAttribute('type')) === 'radio';
            // Un bouton radio ne se défait pas ; au clavier, une flèche en choisit un autre.
            if (radio && input !== 'clavier') continue;
            await (radio ? one.press(await arrowFrom(one)) : act(page.locator(seen).first(), one));
            const rings = radio || redo === 'sonne';
            if (rings) expected.push(radio ? await nameAfterArrow(page, sounds, name) : name);
            await isHeard(rings ? 'joue' : 'coupé', `${name}, refait`);
          }
        });
      });
    }

    // Deux pannes du lecteur, une par langue : le script est le même.
    const broken = lang === 'fr' ? 'refuse' : 'ne répond pas';
    for (const way of ['par le lecteur', `le lecteur ${broken}, par Web Audio`]) {
      test(`${path} — un nouveau son coupe le précédent, et le bouton coupe tout (${way})`, async ({ page, browserName }) => {
        await needSpeakers(page);
        if (way !== 'par le lecteur') {
          await needAudioClock(page, browserName);
          await breakPlayer(page, broken);
        }
        const heard = await openHome(page, home);
        await buttonOf(page, lang).click();
        await ring(page, first);
        await soon(() => heard).toEqual([[first.name, 'joue']]);
        // La voie de secours attend 2,5 s au plus : passées, le son n'est pas parti une seconde fois.
        await page.clock.runFor(5000);
        await ring(page, second);
        await soon(() => heard).toEqual([[first.name, 'coupé'], [second.name, 'joue']]);
        const cut = [[first.name, 'coupé'], [second.name, 'coupé']];
        await buttonOf(page, lang).click();
        await soon(() => heard).toEqual(cut);
        for (const sound of [first, second]) await ring(page, sound);
        await buttonOf(page, lang).click();
        await letPlay(page);
        await ring(page, first);
        await soon(() => heard, 'un geste a sonné, bouton coupé').toEqual([...cut, [first.name, 'fini']]);
      });
    }

    test(`${path} — ce qui bouge pendant qu'on tient sonne dès l'appui, et une seule fois`, async ({ page }) => {
      await needSpeakers(page);
      const heard = await openHome(page, home);
      await buttonOf(page, lang).click();
      const expected: string[] = [];
      for (const { name, seen, box } of sounds.filter(({ press }) => press)) {
        await page.locator(seen).first().hover();
        await page.mouse.down();
        expected.push(name);
        await soon(() => names(heard), `${name}, pas encore lâché`).toEqual(expected);
        await expect(page.locator(box)).not.toBeChecked();
        await page.mouse.up();
        await expect(page.locator(box)).toBeChecked();
      }
      await ring(page, second);
      await soon(() => names(heard)).toEqual([...expected, second.name]);
    });

    const song = sounds.find(({ box }) => box === '#play');
    for (const input of song ? ['souris', 'clavier'] : []) {
      test(`${path} — tenu, le morceau s'arrête au lâcher ; d'un clic, il va à sa fin (${input})`, async ({ page }) => {
        await needSpeakers(page);
        const heard = await openHome(page, home);
        await letPlay(page);
        await buttonOf(page, lang).click();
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
        await soon(() => heard).toEqual([[name, 'coupé'], [name, 'coupé'], [name, 'fini']]);
      });
    }

    test(`${path} — survoler, ou faire défiler du doigt, ne sonne pas`, async ({ page, browserName }) => {
      const heard = await openHome(page, home);
      await buttonOf(page, lang).click();
      // Un doigt qui fait défiler la page part souvent de ce qui sonne. Seul Chromium sait l'imiter.
      if (browserName === 'chromium') {
        const start = page.locator(sounds[0].seen);
        await start.scrollIntoViewIfNeeded();
        const before = await page.evaluate(() => scrollY);
        const { x, y, width, height } = (await start.boundingBox())!;
        const at = { x: x + width / 2, y: y + height / 2 };
        const finger = await page.context().newCDPSession(page);
        await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
        await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...at, y: at.y - 100 }] });
        await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await soon(() => page.evaluate(() => scrollY), 'le doigt ne fait pas défiler la page').toBeGreaterThan(before);
      }
      // `force` : la corde de sol passe sous une autre étiquette tant qu'elle est désaccordée.
      const labels = await page.locator(sounds.map(({ seen }) => seen).join()).all();
      for (const label of labels) if (await label.isVisible()) await label.hover({ force: true });
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
    });

    test(`${path} — allumé ou coupé, le son le reste d'une page à l'autre`, async ({ page }) => {
      test.slow(); // six pages, et les sons se recalculent à chacune
      // L'univers suivant, pour que chacun soit celui où l'on arrive une fois.
      const near = homesWithSound.filter((h) => h.lang === lang);
      const next = near[(near.indexOf(home) + 1) % near.length];
      const heard = await openHome(page, home, next);
      await buttonOf(page, lang).click();
      const expected: string[] = [];
      /** Le bouton est allumé, et il dit vrai : un geste sonne. */
      const isOn = async (where: string, there = lang, gesture = first) => {
        await waitForStyle(page);
        await expect(buttonOf(page, there), where).toHaveAttribute('aria-pressed', 'true');
        await ring(page, gesture);
        expected.push(gesture.name);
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
      await page.locator(`a[href="${next.path}"]`).first().click();
      await page.waitForURL(({ pathname }) => pathname === next.path);
      await isOn('dans un autre univers', lang, twoOf(next)[0]);
      const mute = pages.find((p) => p.lang === lang && !homesWithSound.some((s) => s.path === p.path))!;
      await gotoStyled(page, mute.path);
      await expect(buttonOf(page, lang), 'un bouton dans une page sans son').toHaveCount(0);
      await gotoStyled(page, path);
      await isOn('après une page sans son');

      await buttonOf(page, lang).click();
      await page.reload();
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'false');
    });

    test(`${path} — stockage refusé : le bouton marche quand même, et sans erreur`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await page.addInitScript(() => {
        const get = () => { throw new DOMException('refusé', 'SecurityError'); };
        Object.defineProperty(window, 'localStorage', { get });
      });
      const heard = await openHome(page, home);
      await buttonOf(page, lang).click();
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'true');
      await ring(page, first);
      await soon(() => names(heard)).toEqual([first.name]);
      await buttonOf(page, lang).click();
      await expect(buttonOf(page, lang)).toHaveAttribute('aria-pressed', 'false');
      expect(errors).toEqual([]);
    });

    test.describe(() => {
      test.use({ javaScriptEnabled: false });

      test(`${path} — sans script, pas de bouton, et chaque geste marche`, async ({ page }) => {
        await gotoStyled(page, path);
        await expect(buttonOf(page, lang)).toHaveCount(0);
        for (const { name, seen, box } of sounds) {
          const one = page.locator(box).first();
          const isBox = (await one.getAttribute('type')) !== 'reset';
          await page.locator(seen).first().click();
          // « Refermer le sac » n'est pas une case : le résultat du scanner s'en va, et lui avec.
          await (isBox ? expect(one, name).toBeChecked() : expect(one, name).toBeHidden());
        }
      });
    });
  }
});
