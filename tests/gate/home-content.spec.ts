/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Chaque univers de l'accueil met en scène les mêmes textes, tenus dans
 * `src/i18n/*.json`. Un outil, un chiffre ou un contact que la mise en scène oublie
 * ne casse rien au build : la page est belle, et il manque quelque chose. Les
 * articles, eux, sont comptés dans `post-cards`, et les gestes propres à chaque
 * univers sont dans `world-<univers>`.
 */
import { test, expect } from '@playwright/test';
import { homes, homeStates, putHomeIn } from '../fixtures/home.ts';
import { dict, repos } from '../fixtures/i18n.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';
import { readLostTexts, SPACED_TEXT } from '../helpers/lost-text.ts';

/** Le titre écrit le nombre d'outils en lettres : il ne suit pas tout seul. */
const EIGHT = { fr: /\bhuit\b/i, en: /\beight\b/i } as const;

/** Pour un lien : la place, dans la page, de chaque texte qui n'est ni dedans ni autour. */
const placesAround = (link: Element) => {
  const pinned = (el: Element | null): boolean => !!el && (/sticky|fixed/.test(getComputedStyle(el).position) || pinned(el.parentElement));
  return [...document.querySelectorAll('body :is(a, label, h2, h3, p, li, b, small)')].map((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return {
      text: el.textContent?.replace(/\s+/g, ' ').trim().slice(0, 30),
      around: width > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !link.contains(el) && !el.contains(link) && !pinned(el),
      box: [left + scrollX, top + scrollY, width, height],
    };
  });
};

/** Un point du lien que rien ne recouvre, une fois amené à l'écran. */
const aim = (link: Element) => {
  link.scrollIntoView({ block: 'center', behavior: 'instant' });
  const { left, top, width, height } = link.getBoundingClientRect();
  return [0.5, 0.1, 0.9]
    .map((share) => ({ x: left + width * share, y: top + height / 2 }))
    .find(({ x, y }) => link.contains(document.elementFromPoint(x, y)));
};

const clean = (value: string | null | undefined) => value?.replace(/\s+/g, ' ').trim() ?? '';
const texts = (els: Element[]) => els.map((el) => el.textContent?.replace(/\s+/g, ' ').trim());

test.describe("Contenu de l'accueil", () => {
  for (const { path, lang, world } of homes) {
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

    test(`${path} — chaque outil avec sa description et son dépôt`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const shown = await page.locator('.tool').evaluateAll((tools) =>
        tools.map((tool) => ({
          name: tool.querySelector('h3')?.textContent?.trim(),
          url: tool.querySelector('a')?.getAttribute('href'),
          texts: [...tool.querySelectorAll('p')].map((p) => p.textContent),
        })),
      );
      const wanted = repos(lang);
      expect(shown.map(({ name, url }) => ({ name, url }))).toEqual(wanted.map(({ name, url }) => ({ name, url })));
      for (const [i, { name, description }] of wanted.entries()) {
        expect(shown[i].texts.map(clean), `la description de ${name}`).toContain(clean(description));
      }

      expect(wanted, "le nombre d'outils a changé : le titre l'écrit en lettres").toHaveLength(8);
      await expect(page.locator(`#${d.portfolio.id} h2`)).toHaveText([EIGHT[lang]]);
    });

    test(`${path} — le parcours, les chiffres, le matériel et les contacts`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });

      const steps = await page
        .locator(`#${d.journey.id} h3 + p`)
        .evaluateAll((els) => els.map((el) => [el.previousElementSibling?.textContent, el.textContent]));
      expect(steps.map((step) => step.map(clean))).toEqual(
        expect.arrayContaining(d.journey.items.map(({ label, text }) => [clean(label), clean(text)])),
      );
      expect(await page.locator('main dt').evaluateAll(texts)).toEqual(d.proofs.items.map((p) => clean(p.value)));
      expect(await page.locator('main dd').evaluateAll(texts)).toEqual(d.proofs.items.map((p) => clean(p.text)));
      expect(await page.locator(`#${d.stack.id} ~ ul li`).evaluateAll(texts)).toEqual(d.stack.items.map(clean));

      const contacts = await page
        .locator('.addresses a')
        .evaluateAll((els) => els.map((el) => [el.getAttribute('href'), el.textContent]));
      for (const { href, value } of d.contact.items) {
        expect(clean(contacts.find(([to]) => to === href)?.[1]), `le contact ${href}`).toContain(value);
      }
      expect(contacts).toHaveLength(d.contact.items.length);
    });

    test(`${path} — au clavier, l'écran suit jusqu'à ce qu'on va activer`, async ({ page }) => {
      await gotoStyled(page, path);
      // Une case est invisible : c'est son étiquette qu'il faut avoir sous les yeux, ou,
      // quand l'étiquette est tout un décor, la consigne écrite dedans.
      const lost: string[] = [];
      // Sans étiquette au repos : une question pas encore posée, ou la réponse déjà choisie.
      const silent = ['bath-2', 'bath-3', 'stop-2', 'undecided', 'no-2', 'no-3'];
      for (const id of await page.locator('main input').evaluateAll((els) => els.map((el) => el.id))) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.locator(`#${id}`).focus();
        const seen = await page.evaluate(async (input) => {
          const measure = () =>
            [...document.querySelectorAll<HTMLElement>(`label[for="${input}"]`)]
              // Une étiquette en `display: contents` n'a pas de boîte : ce sont ses enfants qu'on voit.
              .flatMap((el) => (getComputedStyle(el).display === 'contents' ? ([...el.children] as HTMLElement[]) : [el]))
              .filter((el) => el.checkVisibility({ visibilityProperty: true }))
              .map((label) => {
                const hint = [...label.querySelectorAll('.if-mouse, .if-touch')].find((el) => el.checkVisibility());
                const { top, bottom } = (hint ?? label).getBoundingClientRect();
                return (Math.min(bottom, innerHeight) - Math.max(top, 0)) / (bottom - top);
              });
          // Safari fait défiler l'écran un peu après avoir donné le focus.
          const limit = performance.now() + 500;
          let parts = measure();
          while (parts.length && Math.max(...parts) < 0.95 && performance.now() < limit) {
            await new Promise(requestAnimationFrame);
            parts = measure();
          }
          return parts;
        }, id);
        if (!seen.length && !silent.includes(id)) lost.push(`#${id} (aucune étiquette affichée)`);
        if (seen.length && Math.max(...seen) < 0.95) lost.push(`#${id} (${seen.map((s) => s.toFixed(2))})`);
      }
      expect(lost, "choisis, mais hors de l'écran").toEqual([]);
    });

    test(`${path} — aucun texte coupé ni recouvert, même espacé par le visiteur`, async ({ page }) => {
      test.slow(); // chaque état, à trois tailles d'écran
      const lost: string[] = [];
      for (const [width, height] of [[1280, 800], [1920, 1080], [375, 667]]) {
        await page.setViewportSize({ width, height });
        for (const state of homeStates[world]) {
          await gotoStyled(page, path);
          await putHomeIn(page, state);
          const plain = await page.evaluate(readLostTexts);
          await page.addStyleTag({ content: SPACED_TEXT });
          const spaced = await page.evaluate(readLostTexts);
          const hidden = spaced.covered.filter((text) => !plain.covered.includes(text));
          lost.push(...plain.lost.map((text) => `${width}x${height} « ${state.name} » ${text}`));
          lost.push(...spaced.lost.map((text) => `${width}x${height} « ${state.name} » espacé, ${text}`));
          lost.push(...hidden.map((text) => `${width}x${height} « ${state.name} » espacé, recouvert : ${text}`));
        }
      }
      expect(lost, lost.join('\n')).toEqual([]);
    });

    // Un téléphone couché, un zoom à 200 %, un portable : la hauteur manque, et deux textes se
    // retrouvent à la même place. Comparé au grand écran, où chaque recouvrement est voulu.
    test(`${path} — dans une fenêtre basse, aucun texte de plus n'est recouvert`, async ({ page }) => {
      test.slow();
      const lost: string[] = [];
      for (const state of homeStates[world]) {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoStyled(page, path);
        await putHomeIn(page, state);
        const { covered } = await page.evaluate(readLostTexts);
        for (const [width, height] of [[844, 390], [740, 360], [1366, 650]]) {
          await page.setViewportSize({ width, height });
          const low = await page.evaluate(readLostTexts);
          const more = [...low.lost, ...low.covered.filter((text) => !covered.includes(text)).map((text) => `recouvert : ${text}`)];
          lost.push(...more.map((text) => `${width}x${height} « ${state.name} » ${text}`));
        }
      }
      expect(lost, lost.join('\n')).toEqual([]);
    });

    // Un lien qui grandit au survol ne tient plus sur sa ligne : il passe dessous, quitte la souris,
    // rétrécit, revient, et la page tremble sans fin. Selon la largeur, tout le monde ne le voit pas.
    test(`${path} — survoler un lien ne pousse rien autour de lui`, async ({ page }) => {
      test.slow(); // chaque lien et chaque étiquette, à deux tailles d'écran
      const pushed: string[] = [];
      let hovered = 0;
      for (const [width, height] of [[1280, 800], [320, 568]]) {
        await page.setViewportSize({ width, height });
        await gotoStyled(page, path);
        await page.evaluate(() => document.fonts.ready);
        // Vu depuis une balise qui ne contient rien : tous les textes en sont. `null` : caché au départ.
        const before = (await page.locator('head').evaluate(placesAround)).map(({ around, box }) => (around ? box : null));
        for (const link of await page.locator('a, label').all()) {
          const point = await link.evaluate(aim);
          if (!point) continue; // caché, ou derrière un autre
          await page.mouse.move(point.x, point.y);
          hovered++;
          const after = await link.evaluate(placesAround);
          const moved = after.filter(({ around, box }, i) => around && before[i]?.some((side, k) => Math.abs(side - box[k]) > 1));
          if (moved.length) pushed.push(`${width} px, « ${clean(await link.textContent())} » pousse ${moved.length} textes, dont « ${moved[0].text} »`);
        }
      }
      expect(hovered, 'presque rien n\'a été survolé : le test ne prouve plus rien').toBeGreaterThan(60);
      expect(pushed, pushed.join('\n')).toEqual([]);
    });

    // WebKit ne relisait pas `:has(a:is(:hover, :focus-visible))` quand le pointeur arrivait droit d'ailleurs : la
    // place de l'article restait vide, ou gardait le précédent. Le premier mouvement le montrait presque toujours.
    // `invariants/pointed-has` interdit cette écriture, là même où WebKit ne tourne pas.
    test(`${path} — l'article pointé s'affiche, et lui seul, dès le premier mouvement`, async ({ context }) => {
      for (const pointed of [1, 4, 9]) {
        const page = await context.newPage(); // rien n'y a encore été survolé
        await gotoStyled(page, path);
        await page.locator('.posts li > a').nth(pointed).hover();
        const shown = () =>
          page.locator('.posts .view').evaluateAll((all) =>
            all.flatMap((el, i) => (getComputedStyle(el).visibility === 'visible' ? [i] : [])),
          );
        await expect.poll(shown, { timeout: 15_000 }).toEqual([pointed]); // un moteur sans carte graphique est lent
        await page.close();
      }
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
  }

  test('en français, aucune ligne ne peut commencer par une ponctuation', async ({ page }) => {
    const loose: string[] = [];
    for (const { path } of homes.filter(({ lang }) => lang === 'fr')) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const all = (await page.locator('body').textContent()) ?? '';
      loose.push(...(all.match(/\S+ [»:;?!%]|« \S+/g) ?? []).map((found) => `${path} ${found}`));
    }
    expect(loose, 'une espace insécable manque').toEqual([]);
  });
});
