/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact haut. Les contrastes WCAG AA étaient le
 * seul contrôle que la suite ne reprenait pas, et un défaut de contraste ne
 * casse rien au build : il ne se voit que chez le lecteur qu'il exclut.
 *
 * POURQUOI BLOQUANT, alors que le plan écrit visait le niveau informatif. Deux
 * mesures du 10.10 ont changé la réponse, et dans cet ordre.
 *
 *   1. Le motif attendu du niveau informatif — « axe est un tiers, donc pas
 *      déterministe » — ne tient pas ici : 0 violation sur les 26 pages d'alors, trois
 *      runs verts, aucune dépendance à un tiers au moment du run, et
 *      `@axe-core/playwright` est épinglé EXACT. Un changement de jeu de
 *      règles ne peut donc arriver que dans une PR de dépendance, qui est
 *      exactement l'endroit où l'on veut voir le rouge.
 *   2. Le niveau informatif ne pouvait de toute façon pas être informatif. Les
 *      deux runs de l'action composite écrivent dans le MÊME `allure-results`,
 *      le quality gate porte `maxFailures: 0`, et l'étape de rapport n'est pas
 *      en `continue-on-error`. Reproduit : 150 résultats bloquants verts plus
 *      2 échecs informatifs donnent `maxFailures actual 2` et un code de
 *      sortie 1, donc un job rouge. Un contrôle qui fait échouer le job EST un
 *      gate ; le nommer autrement n'aurait trompé que nous. Détail dans
 *      `.github/actions/qa/action.yml`, entrée `check-projects`.
 *
 * TROIS CHOSES DISTINCTES, et la troisième est la seule qui ne soit pas
 * évidente.
 *
 * 1. AUCUNE VIOLATION, règles WCAG 2.0 et 2.1 niveaux A et AA. Les étiquettes
 *    `best-practice` d'axe sont délibérément EXCLUES — ce sont des opinions
 *    d'outil, pas des critères de conformité, et les mélanger ferait porter au
 *    gate des règles qu'aucun référentiel n'exige.
 *
 *    L'accueil est analysé dans CHACUN de ses états : ce qu'un geste révèle est
 *    invisible à l'ouverture, donc axe n'en dit rien. Et, s'il a des bruitages, une
 *    fois de plus avec le son allumé : le bouton change de couleur et de dessin.
 *
 * 2. LA RÈGLE DE CONTRASTE A TROUVÉ QUELQUE CHOSE À MESURER — et ce point est
 *    plus faible que je ne l'avais écrit, la mesure ayant corrigé l'énoncé.
 *
 *    L'intention était de se protéger de la course documentée dans
 *    `fixtures/styled-page.ts` : lire du style avant que la feuille externe
 *    soit appliquée. MESURÉ le 10.10, feuille `_astro/*.css` coupée par
 *    `page.route(...).abort()` et navigation en `domcontentloaded` : axe rend
 *    **0 violation et 85 nœuds de contraste CONFORMES**, sans rien déclarer
 *    d'inapplicable ni d'indécis. Il mesure tranquillement le noir sur blanc
 *    par défaut du navigateur. Donc un run d'axe vert ne dit RIEN tant que la
 *    feuille n'est pas prouvée appliquée, et aucune assertion de comptage ne
 *    rattrape ça : 85 nœuds non stylés contre 74 stylés, le nombre ne
 *    discrimine pas.
 *
 *    Ce qui protège est donc `gotoStyled`, et lui seul — vérifié dans la même
 *    mesure : sur la page privée de sa feuille, il échoue avec son propre
 *    message. Les deux assertions ci-dessous gardent un périmètre réel mais
 *    ÉTROIT, et il est écrit ici pour ne pas être relu plus large : elles
 *    attrapent une page où axe n'a mesuré aucun texte du tout — page blanche,
 *    injection ratée, catalogue qui pointe une URL sans contenu —, pas une
 *    page mal stylée. Mesuré sur les 26 pages d'alors : 31 à 82 nœuds conformes, et
 *    `color-contrast` n'est `inapplicable` sur aucune.
 *
 * 3. L'INDÉCISION EST BORNÉE PAR UNE RÈGLE, PAS PAR UNE LISTE. axe classe en
 *    `incomplete` ce qu'il refuse de trancher, et refuser de trancher est le
 *    comportement correct : un « indécis » n'est pas un « conforme ».
 *
 *    Les accueils écrivent volontairement sur des images, des dégradés et des formes
 *    qui se chevauchent. Mesuré le 26.12, sous Windows : 17 à 102 textes indécis selon
 *    l'univers et l'état. Le blog aussi depuis T78, le long de son décor. La règle
 *    tenue ici : un texte indécis n'est toléré que dans les sections nommées plus bas,
 *    et seulement pour les motifs relevés dans chacune. Un motif nouveau, ou un texte
 *    indécis ailleurs, passe au rouge en se nommant.
 *
 *    Ce que cette spec NE dit pas : que ces textes sont assez contrastés. Ils ont
 *    été mesurés à la main, du 25 au 27.12, sur les pixels affichés (voir
 *    `tests/README.md`), et rien ne les surveille depuis. Un vérificateur maison
 *    le ferait, mais `tests/README.md` l'écarte : un second vérificateur finirait
 *    par contredire le premier.
 */
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { homes, homeStates, putHomeIn } from '../fixtures/home.ts';
import { dict } from '../fixtures/i18n.ts';
import { openedPages, samplePages, type World } from '../fixtures/pages.ts';
import { homesWithSound } from '../fixtures/sound.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

/**
 * Conformité seulement. WCAG 2.2 n'est pas exclu par principe mais parce que
 * ses critères automatisables n'apportent rien ici : le site n'a ni cible tactile
 * dense (les boutons du filtre font 38 px de haut, le critère en demande 24), ni
 * interaction au survol.
 */
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] as const;

/** Par univers, les sections où du texte reste indécis, et les motifs d'axe relevés. */
type Tolerated = Readonly<Record<string, readonly string[]>>;
const TOLERATED_INCOMPLETE: Readonly<Record<World, Tolerated>> = {
  xray: {
    // Les étiquettes d'abord, plus précises que leur section `.tools`. Leur fond est
    // opaque : ce qui est dessous ne compte pas. L'une d'elles arrive au bord du dessin,
    // où axe tranche sous Windows et hésite sous Linux.
    '.notes': ['elmPartiallyObscuring'],
    '.bag': ['bgOverlap', 'elmPartiallyObscuring'], // étiquettes posées sur la radio du sac
    '.tools': ['elmPartiallyObscured'], // grand nom d'outil, sous le bord du dessin
    '.posts': ['elmPartiallyObscuring'], // titre d'article à côté de son dessin
    '.customs': ['bgGradient', 'shortTextContent', 'bgOverlap'], // papier à trame, numéros
    '.exit': ['elmPartiallyObscured', 'elmPartiallyObscuring', 'bgOverlap'], // portiques
    // Un nom sur deux lignes : axe croit la seconde posée sur le haut de l'image du sac, rogné.
    '.worlds': ['elmPartiallyObscuring'],
  },
  // Contraste réel mesuré le 25.12, chaque geste compris : tout passe, à trois tailles.
  // Le bouton du son, ajouté le 26.12 : 7,2 pour 1 au pire, de 320 à 1920 px.
  guitar: {
    '.menu': ['pseudoContent'], // posé sur un voile sombre
    '.opening': ['bgGradient', 'elmPartiallyObscuring', 'bgOverlap'], // le bas du manche, dans l'ombre
    '.tools': ['bgOverlap', 'bgGradient'], // les noms sur l'épicéa, l'étiquette du luthier
    '.posts': ['pseudoContent', 'bgGradient', 'shortTextContent'], // le papier, ses scotchs, les rangs
    '.journey': ['bgGradient', 'bgOverlap'], // un fond bordeaux, toujours sombre
    '.contact': ['bgGradient', 'imgNode'], // le palissandre, et les étiquettes à fond opaque
    '.foot': ['bgImage', 'bgOverlap'], // le palissandre, sous l'échantillon qui dépasse
  },
  japan: {
    '.menu': ['bgImage'], // fond nuit, sous l'échantillon qui dépasse
    '.opening': ['bgOverlap', 'pseudoContent', 'shortTextContent'], // le texte sur l'eau, les lettres de la toile
    '.tools': ['bgGradient', 'pseudoContent'], // les noms sur l'indigo, l'outil sur la lumière
    // La ruelle de nuit, la grande lanterne, et les nombres des tentures, trop courts pour axe :
    // 3,7 pour 1 au pire, mesuré le 27.12, en grands caractères, où il en faut 3.
    '.posts': ['bgImage', 'bgGradient', 'pseudoContent', 'shortTextContent'],
    '.journey': ['bgGradient', 'pseudoContent'], // le ciel du soir, le tissu du panneau
    '.contact': ['bgGradient', 'pseudoContent'], // le bois, la carte
  },
  sport: {
    '.menu': ['bgOverlap'], // les traces du nom, tournées, dépassent leur section : découpées avant les mots
    '.opening': ['bgOverlap', 'elmPartiallyObscuring', 'imgNode'], // la trace et l'aube, sous un texte à halo sombre
    '.tools': ['bgOverlap', 'imgNode', 'shortTextContent'], // le corps passe à côté du texte, le grand nom en lettres
    '.posts': ['bgGradient', 'bgOverlap'], // le ciel, puis le sol nuit au pied des sommets
    '.journey': ['pseudoContent'], // le papier éclairci derrière le texte
    '.contact': ['bgOverlap', 'elmPartiallyObscuring'], // le titre, à côté de la barre
  },
  game: {
    '.menu': ['bgImage'], // posé sur le château, avec un contour noir
    '.opening': ['bgImage', 'bgOverlap', 'elmPartiallyObscuring'], // fenêtres à fond opaque, sur la scène
    '.tools': ['elmPartiallyObscured', 'bgOverlap', 'bgImage'], // fonds opaques, sur la salle
    '.steps': ['pseudoContent'], // la pierre sous chaque feu, à côté du texte
    '.contact': ['bgImage', 'elmPartiallyObscuring'], // le titre sur la montagne, le dialogue
  },
};

/** Le blog garde le menu, le pied et le bouton de son univers, et ajoute ses propres sections. */
const ON_THE_BLOG: Readonly<Record<World, Tolerated>> = {
  xray: {
    ...TOLERATED_INCOMPLETE.xray,
    '.leaf': ['bgGradient', 'elmPartiallyObscuring', 'pseudoContent'], // un tableau sur la trame, le titre à côté de la bande, du code dans un titre de partie
    '.foot': ['bgOverlap'], // le bout de la bande
  },
  guitar: {
    ...TOLERATED_INCOMPLETE.guitar,
    '.leaf': ['bgGradient', 'pseudoContent'], // le papier, un médiator devant chaque partie
    '.catalog': ['bgGradient', 'pseudoContent', 'shortTextContent'], // le bois, les pochettes, les nombres
  },
  japan: {
    ...TOLERATED_INCOMPLETE.japan,
    '.article': ['bgGradient', 'pseudoContent', 'elmPartiallyObscured'], // la nuit, le papier, un tableau qui défile
    // Les lampes, les nombres. Derrière un extrait de neuf lignes, la nuit s'arrête en chemin : la lampe
    // est opaque, rien n'en passe. 10,2 pour 1 au pire, mesuré le 29.12, à trois tailles.
    '.catalog': ['bgGradient', 'pseudoContent', 'shortTextContent', 'elmPartiallyObscuring'],
  },
  sport: {
    ...TOLERATED_INCOMPLETE.sport,
    '.article': ['pseudoContent', 'bgOverlap', 'complexTextShadows', 'elmPartiallyObscuring'], // le ciel, la craie, le halo du titre
    '.catalog': ['complexTextShadows', 'shortTextContent'], // le titre à halo, les nombres
    '.posts': ['bgGradient', 'bgOverlap', 'elmPartiallyObscuring', 'imgNode'], // les sommets, à côté des titres
  },
  game: {
    ...TOLERATED_INCOMPLETE.game,
    '.catalog': ['pseudoContent'], // la flèche du menu devant chaque numéro
  },
};

/** Une flèche seule : axe n'y voit pas de lettre à mesurer. Elle a la couleur du mot d'à côté, qu'il mesure. */
const ARROW = 'nonBmp';

/** Analyse la page telle qu'elle est affichée, et juge les trois points de l'en-tête. */
async function expectAccessible(page: Page, what: string, tolerated: Tolerated): Promise<void> {
  const result = await new AxeBuilder({ page }).withTags([...WCAG_AA_TAGS]).analyze();

  // --- 1. Aucune violation --------------------------------------------------
  // Le message localise le défaut : règle, gravité, premiers sélecteurs
  // fautifs. Un « 3 violations » sans sélecteur obligerait à rejouer axe à la
  // main pour savoir quoi corriger.
  const detail = result.violations
    .map((v) => {
      const targets = v.nodes
        .slice(0, 5)
        .map((n) => n.target.join(' '))
        .join(' | ');
      const more = v.nodes.length > 5 ? ` (+${v.nodes.length - 5} autres)` : '';
      return `  · ${v.id} [${v.impact}] ${v.nodes.length} nœud(s) : ${targets}${more}`;
    })
    .join('\n');

  expect(
    result.violations.map((v) => v.id),
    `violations WCAG A/AA sur ${what} (axe-core ${result.testEngine.version}) :\n${detail}`,
  ).toEqual([]);

  // --- 2. La règle de contraste a tourné ------------------------------------
  expect(
    result.passes.find((r) => r.id === 'color-contrast')?.nodes.length ?? 0,
    `aucun nœud CONFORME au contraste sur ${what} : la règle n'a trouvé aucun texte à ` +
      'mesurer, donc « aucune violation » est creux. Chercher une page blanche, une ' +
      "injection d'axe ratée, ou un catalogue qui pointe une URL sans contenu — pas un " +
      "défaut de style, qu'axe ne verrait de toute façon pas (cf. en-tête, point 2).",
  ).toBeGreaterThan(0);

  // --- 3. L'indécision reste bornée par une règle ----------------------------
  const undecided = result.incomplete.flatMap((rule) =>
    rule.nodes.map((node) => {
      const data = node.any.find((check) => check.id === rule.id)?.data as { messageKey?: string } | null;
      return { rule: rule.id, target: String(node.target[0]), motive: data?.messageKey ?? 'sans motif' };
    }),
  );
  if (undecided.length === 0) return;

  const sections = await page.evaluate(
    ({ targets, known }) =>
      targets.map((t) => known.find((section) => document.querySelector(t)?.closest(section)) ?? ''),
    { targets: undecided.map((n) => n.target), known: Object.keys(tolerated) },
  );
  const unexpected = undecided
    .map((node, i) => ({ ...node, section: sections[i] }))
    .filter(
      ({ rule, motive, section }) =>
        rule !== 'color-contrast' || ![...(tolerated[section] ?? []), ARROW].includes(motive),
    )
    .map(({ rule, target, motive, section }) => `${rule} (${motive}) : ${target} [${section || 'hors section'}]`);
  expect(
    unexpected,
    `axe ne tranche pas, sur ${what}, là où il tranchait. Soit du texte a été posé sur un ` +
      "fond qu'il ne sait pas réduire à une couleur, soit le motif est nouveau : le mesurer " +
      "avant de l'ajouter à la liste.",
  ).toEqual([]);

  // L'inconnu reste VISIBLE dans le rapport au lieu d'être avalé par un test
  // vert : c'est tout l'intérêt de le borner plutôt que de l'ignorer.
  test.info().annotations.push({
    type: 'contraste inconnu',
    description: `${undecided.length} texte(s) qu'axe refuse de trancher sur ${what}. Ni conforme ni en défaut : inconnu.`,
  });
}

test.describe('Axe — WCAG 2.1 AA', () => {
  for (const { path, kind, world } of new Set([...openedPages, ...samplePages])) {
    test(`${path} — aucune violation, contraste réellement mesuré`, async ({ page }) => {
      // `gotoStyled` et non `domcontentloaded` : cette spec lit du STYLE
      // CALCULÉ. Voir le point 2 de l'en-tête.
      await gotoStyled(page, path);
      await expectAccessible(page, path, (kind === 'home' ? TOLERATED_INCOMPLETE : ON_THE_BLOG)[world]);
    });
  }

  // Sur un téléphone, le blog se range autrement, et ses textes passent sur d'autres fonds.
  for (const { path, world } of samplePages) {
    test(`${path} — aucune violation, à 375 px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await gotoStyled(page, path);
      await expectAccessible(page, `${path} à 375 px`, ON_THE_BLOG[world]);
    });
  }

  for (const { path, world } of homes) {
    for (const width of [1280, 375]) {
      test(`${path} — chaque geste, à ${width} px`, async ({ page }) => {
        test.slow(); // six ou sept pages analysées dans un seul test
        await page.setViewportSize({ width, height: width === 375 ? 667 : 800 });
        for (const state of homeStates[world]) {
          await gotoStyled(page, path);
          await putHomeIn(page, state);
          await expectAccessible(page, `${path} « ${state.name} » à ${width} px`, TOLERATED_INCOMPLETE[world]);
        }
      });
    }
  }

  for (const { path, lang, world } of homesWithSound) {
    for (const width of [1280, 375]) {
      test(`${path} — son allumé, à ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 375 ? 667 : 800 });
        await gotoStyled(page, path);
        const button = page.getByRole('button', { name: dict[lang].worlds.sound, exact: true });
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expectAccessible(page, `${path}, son allumé, à ${width} px`, TOLERATED_INCOMPLETE[world]);
      });
    }
  }
});
