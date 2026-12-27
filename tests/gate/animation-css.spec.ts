/**
 * GATE — bloquant.
 *
 * Risque : probabilité MOYENNE × impact faible à l'écran, MOYEN à l'impression.
 *
 * Cette spec existe parce qu'une animation correcte dans la source a été morte
 * en production pendant des semaines, sans que personne le voie, revue manuelle
 * comprise. Ce n'était visible que dans les octets servis.
 *
 * LE DÉFAUT, mesuré le 08.10. La source écrivait le raccourci puis la timeline :
 *
 *     animation: reveal-fade linear both;
 *     animation-timeline: view();
 *
 * et `lightningcss`, le minifieur, les refusionnait en
 * `animation: linear both reveal-fade view()`. Or ce raccourci n'accepte aucune
 * timeline : le navigateur rejette la déclaration EN ENTIER, donc
 * `animation-name: none`.
 *
 * L'animation en question a disparu avec l'ancien accueil (T69), mais d'autres suivent
 * le défilement depuis : les torches du jeu, les lanternes du Japon. Les deux premières
 * assertions portent donc sur TOUTES les animations servies, et non sur une règle.
 *
 * UN SECOND, mesuré le 25.12 : quand une même règle écrit `translate` et `transform`, le
 * minifieur ne garde que le second. Le bas d'une description manquait à l'impression, et
 * les octets servis n'en disent rien. Ce contrôle-là lit donc la source.
 *
 * Que le mouvement aille jusqu'au bout se vérifie en nuit, dans
 * `nightly/reduced-motion` : un gate ne dépend jamais de l'avancement d'une
 * animation.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { gotoStyled } from '../fixtures/styled-page.ts';
import { listFiles, readDistText, requireDist } from '../fixtures/dist.ts';
import { homes, homeStates, homesOf, putHomeIn } from '../fixtures/home.ts';
import { repos } from '../fixtures/i18n.ts';
import { pages, worldPaths, worlds } from '../fixtures/pages.ts';
import { repoRoot } from '../fixtures/paths.ts';

/** Les noms d'animation définis, et ceux que des règles emploient, vus par le moteur. */
const readAnimations = () => {
  const defined = new Set<string>();
  const used = new Set<string>();
  const written: string[] = [];
  const walk = (rules: CSSRuleList): void => {
    for (const rule of [...rules]) {
      if (rule instanceof CSSKeyframesRule) defined.add(rule.name);
      // Une règle de style porte elle aussi des `cssRules` depuis le nesting :
      // lire ses déclarations d'abord, puis descendre.
      if (rule instanceof CSSStyleRule) {
        const { animation, animationName } = rule.style;
        if (animationName.includes('var(') || animation.includes('var(')) written.push(animation, animationName);
        else for (const name of animationName.split(',')) used.add(name.trim());
        for (const property of rule.style) {
          if (property.startsWith('--')) written.push(rule.style.getPropertyValue(property));
        }
      }
      if ('cssRules' in rule && !(rule instanceof CSSKeyframesRule)) walk(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of [...document.styleSheets]) walk(sheet.cssRules);
  // Dès qu'une déclaration contient `var()`, le CSSOM n'en donne plus que le texte.
  for (const word of written.flatMap((value) => value.match(/[\w-]+/g) ?? [])) {
    if (defined.has(word)) used.add(word);
  }
  used.delete('');
  used.delete('none');
  return { defined: [...defined].sort(), used: [...used].sort() };
};

test.describe('Animations — les octets servis', () => {
  test('aucun raccourci `animation` ne transporte de timeline', () => {
    requireDist();
    const css = listFiles()
      .filter((f) => f.endsWith('.css'))
      .map((f) => readDistText(f))
      .join('\n');

    // Le préfixe obligatoire écarte `animation-name:` & co : seul le raccourci compte.
    const shorthands = [...css.matchAll(/(?:^|[;{\s])animation\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
    expect(shorthands.length, 'aucun raccourci `animation` lu : le contrôle serait vide').toBeGreaterThan(0);

    expect(
      shorthands.filter((v) => /\b(?:view|scroll)\s*\(/.test(v)),
      'un raccourci `animation` embarque une fonction de timeline : le navigateur ' +
        'rejette la déclaration ENTIÈRE (`animation-name: none`). Écrire les ' +
        'longhands — le minifieur ne les refusionne pas.',
    ).toEqual([]);
  });

  test('aucune règle ne mélange `transform` avec `translate`, `rotate` ou `scale`', async ({ page }) => {
    const src = join(repoRoot, 'src');
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.css'))
      .map((name) => ({ name, css: readFileSync(join(src, name), 'utf8') }));
    expect(files.length, 'aucune feuille de style lue : le contrôle serait vide').toBeGreaterThan(worlds.length);

    const mixed = await page.evaluate((sheets) => {
      const found: string[] = [];
      const walk = (name: string, rules: CSSRuleList): void => {
        for (const rule of [...rules]) {
          if (rule instanceof CSSStyleRule || rule instanceof CSSKeyframeRule) {
            const { transform, translate, rotate, scale } = rule.style;
            const where = rule instanceof CSSStyleRule ? rule.selectorText : `@keyframes, ${rule.keyText}`;
            if (transform && (translate || rotate || scale)) found.push(`${name} : ${where}`);
          }
          if ('cssRules' in rule) walk(name, rule.cssRules as CSSRuleList);
        }
      };
      for (const { name, css } of sheets) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        walk(name, sheet.cssRules);
      }
      return found;
    }, files);
    expect(mixed, 'le minifieur en perdrait une moitié : écrire deux règles, ou tout dans `transform`').toEqual([]);
  });

  // L'accueil, puis un article : le blog de chaque univers a une feuille de plus.
  const articles = worlds.map((world) => pages.find((p) => p.world === world && p.kind === 'article')!.path);
  for (const path of [...worlds.map((world) => worldPaths[world][0]), ...articles]) {
    test(`${path} — le moteur ACCEPTE les animations (CSSOM)`, async ({ page }) => {
      // Le CSSOM, pas le rendu : ce projet tourne en `reduce`, où rien ne bouge. Une
      // déclaration rejetée n'y figure pas, et sa keyframe se retrouve orpheline.
      await gotoStyled(page, path);
      const { defined, used } = await page.evaluate(readAnimations);
      expect(defined.length, 'aucune keyframe : la page n\'anime plus rien').toBeGreaterThan(0);
      expect(used, 'une keyframe sans règle, ou une règle sans keyframe').toEqual(defined);
    });
  }
});

/**
 * Ce que chaque élément finit par montrer, ses animations menées à leur terme. Celles
 * que le défilement conduit n'ont pas de terme : leurs éléments sont mis de côté.
 */
const readFinalLook = (page: Page) =>
  page.evaluate(async () => {
    const scrolled = new Set<Element | null>();
    for (const { effect, timeline } of document.getAnimations())
      if (timeline !== document.timeline) scrolled.add((effect as KeyframeEffect).target);
    // La liste est relue à chaque image : une transition peut en annuler une autre, ou en
    // lancer une. Celles qui bouclent sans fin sont laissées à leur rythme.
    const running = () =>
      document.getAnimations().filter(
        ({ effect, timeline, playState }) =>
          timeline === document.timeline && playState === 'running' && effect?.getComputedTiming().endTime !== Infinity,
      );
    while (running().length) {
      // Accélérées, et non coupées par `finish()` : WebKit garde alors parfois l'opacité du
      // moment, pour toujours (mesuré le 26.12). Un million de fois : une transition qui
      // attend 99 999 s, pour ne jamais revenir en arrière, finit elle aussi tout de suite.
      for (const animation of running()) animation.playbackRate = 1e6;
      await new Promise(requestAnimationFrame);
    }
    // Une image de plus : WebKit dit une animation finie avant d'en avoir posé la dernière valeur
    // (26.12, machine chargée : 6 lectures fausses sur 48 sans cette attente, aucune avec).
    await new Promise(requestAnimationFrame);
    // Le chronomètre du sport compte la durée d'un mouvement : sans lui, rien à afficher.
    return [...document.querySelectorAll('main :not(.seconds)')].map((el) => {
      const name = `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">`;
      // Un outil qui n'est pas choisi n'a aucune boîte : son style n'est celui de rien.
      if (!el.checkVisibility()) return { name, look: 'absent' };
      const look = ['', '::before', '::after'].map((part) => {
        const { opacity, visibility, content } = getComputedStyle(el, part || null);
        return part && content === 'none' ? '' : `${part} ${opacity} ${visibility}`;
      });
      return { name, look: scrolled.has(el) ? null : look.join('') };
    });
  });

test.describe('Sans mouvement', () => {
  for (const { path, world } of homes) {
    test(`${path} — un visiteur qui refuse le mouvement voit la même fin`, async ({ page }) => {
      // Chaque état charge la page deux fois. Mesuré le 26.12 : 3 à 4 s par univers, 11 s
      // pour le sport, dont les onze échos du nom sont longs à dessiner sans carte
      // graphique ; plus de 30 s avec huit tests en même temps.
      test.slow();
      // Mesuré le 25.12 : la carte du jeu ne s'éclairait que par une animation. Sans elle,
      // les trois feux allumés ne révélaient rien.
      for (const state of homeStates[world]) {
        const looks = [];
        for (const reducedMotion of ['no-preference', 'reduce'] as const) {
          await page.emulateMedia({ reducedMotion });
          await gotoStyled(page, path);
          await putHomeIn(page, state);
          looks.push(await readFinalLook(page));
        }
        const [moving, still] = looks;
        const missing = moving
          .map(({ name, look }, i) => ({ name, look, still: still[i].look }))
          .filter(({ look, still }) => look !== null && look !== still)
          .map(({ name, look, still }) => `${name} : ${look} avec, ${still} sans`);
        expect(missing, `« ${state.name} »`).toEqual([]);
      }
    });
  }

  for (const { path, world } of homes) {
    test(`${path} — sous \`reduce\`, aucun état ne bouge`, async ({ page }) => {
      for (const state of homeStates[world]) {
        await gotoStyled(page, path);
        await putHomeIn(page, state);
        // Le rang du dernier outil choisi tient dans une transition d'un jour : elle
        // retient un ordre (`z-index`), et ne bouge rien.
        const moving = await page.evaluate(
          () =>
            document
              .getAnimations()
              .filter((a) => !(a instanceof CSSTransition && a.transitionProperty === 'z-index')).length,
        );
        expect(moving, `« ${state.name} » bouge malgré la préférence du visiteur`).toBe(0);
      }
    });
  }

  for (const { path, lang } of homes) {
    test(`${path} — à l'impression, tout est écrit et rien ne bouge`, async ({ page }) => {
      // À l'écran, un outil à la fois : imprimée telle quelle, la page en perdrait
      // sept, et garderait un rayon arrêté au milieu du dessin.
      await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' });
      await gotoStyled(page, path);

      for (const { name, description } of repos(lang)) {
        const tool = page.locator('.tool').filter({ has: page.getByRole('heading', { name, exact: true }) });
        await expect(tool.getByText(description), `${name} manque à l'impression`).toBeVisible();
      }
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  }

  for (const { path } of homesOf('xray')) {
    test(`${path} — à l'impression, aucun rayon sur les dessins`, async ({ page }) => {
      await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' });
      await gotoStyled(page, path);
      const beams = await page
        .locator('.beam-line')
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
      expect([...new Set(beams)]).toEqual(['0']);
    });
  }
});
