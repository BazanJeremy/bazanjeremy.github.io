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
 * L'animation en question a disparu avec l'ancien accueil (T69), et aucune règle
 * n'emploie plus de timeline. Le minifieur, lui, est toujours là : les deux
 * premières assertions portent donc sur TOUTES les animations servies, et non sur
 * une règle.
 *
 * Que le mouvement aille jusqu'au bout se vérifie en nuit, dans
 * `nightly/reduced-motion` : un gate ne dépend jamais de l'avancement d'une
 * animation.
 */
import { test, expect } from '@playwright/test';
import { gotoStyled } from '../fixtures/styled-page.ts';
import { listFiles, readDistText, requireDist } from '../fixtures/dist.ts';
import { homes, homeStates, putHomeIn } from '../fixtures/home.ts';
import { repos } from '../fixtures/i18n.ts';

/** Les noms d'animation définis, et ceux que des règles emploient, vus par le moteur. */
const readAnimations = () => {
  const defined = new Set<string>();
  const used = new Set<string>();
  const walk = (rules: CSSRuleList): void => {
    for (const rule of [...rules]) {
      if (rule instanceof CSSKeyframesRule) defined.add(rule.name);
      // Une règle de style porte elle aussi des `cssRules` depuis le nesting :
      // lire ses déclarations d'abord, puis descendre.
      if (rule instanceof CSSStyleRule) {
        for (const name of rule.style.animationName.split(',')) used.add(name.trim());
      }
      if ('cssRules' in rule && !(rule instanceof CSSKeyframesRule)) walk(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of [...document.styleSheets]) walk(sheet.cssRules);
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

  test('le moteur ACCEPTE les animations de l\'accueil (CSSOM)', async ({ page }) => {
    // Le CSSOM, pas le rendu : ce projet tourne en `reduce`, où rien ne bouge. Une
    // déclaration rejetée n'y figure pas, et sa keyframe se retrouve orpheline.
    await gotoStyled(page, '/');
    const { defined, used } = await page.evaluate(readAnimations);
    expect(defined.length, 'aucune keyframe : l\'accueil n\'anime plus rien').toBeGreaterThan(0);
    expect(used, 'une keyframe sans règle, ou une règle sans keyframe').toEqual(defined);
  });
});

test.describe('Sans mouvement', () => {
  for (const { path } of homes) {
    test(`${path} — sous \`reduce\`, aucun état ne bouge`, async ({ page }) => {
      for (const state of homeStates) {
        await gotoStyled(page, path);
        await putHomeIn(page, state);
        const moving = await page.evaluate(() => document.getAnimations().length);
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
      const beams = await page
        .locator('.beam-line')
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
      expect([...new Set(beams)], 'un rayon s\'imprime sur un dessin').toEqual(['0']);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  }
});
