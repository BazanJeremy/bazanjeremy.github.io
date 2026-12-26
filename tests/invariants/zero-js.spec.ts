/**
 * GATE — bloquant. Sans navigateur : assertions fs seules sur `dist/`.
 *
 * Risque : probabilité basse × impact maximal.
 *
 * LA RÈGLE, depuis le 26.12 : un seul script, celui des bruitages, écrit dans les
 * accueils qui en ont, et nulle part ailleurs. Jusque-là, le site n'en avait aucun.
 * L'accord est de Jérémy : « D'accord, lance », à la question « D'accord pour du
 * JavaScript sur les dix pages d'accueil ? ».
 *
 * CE QUI TIENT TOUJOURS, et c'est l'argument du projet face à chaque alerte
 * Dependabot : aucune dépendance n'est livrée au visiteur. Le site est statique,
 * `dist/` n'a aucun fichier `.js`, et le script des bruitages ne contient que du code
 * de `src/`. Un CVE de disponibilité dans une dépendance de build n'a donc pas
 * d'entrée hostile ici — mais cet argument ne tient que si la mesure est vraie. Elle
 * est vérifiée à chaque passage.
 *
 * La probabilité est basse, mais elle n'est pas nulle : une seule intégration Astro
 * ajoutée, un composant de framework, une balise <script> dans un article, un paquet
 * importé par un bruitage, et l'argument tombe sans que personne le remarque.
 *
 * Mesuré le 26.12 sur `dist/` : 0 fichier `.js`, et une balise `<script>` sur 2 des
 * 54 pages, l'accueil guitare dans les deux langues.
 */
import { join, sep } from 'node:path';
import { test, expect } from '@playwright/test';
import { htmlFileToUrlPath, listFiles, listHtmlFiles, readDistText, requireDist } from '../fixtures/dist.ts';
import { pages } from '../fixtures/pages.ts';
import { repoRoot } from '../fixtures/paths.ts';
import { homesWithSound } from '../fixtures/sound.ts';
import { compiledSounds } from '../helpers/compiled-sounds.ts';

test.describe('Invariant 0-JS, sauf les bruitages des accueils', () => {
  test.beforeAll(() => requireDist());

  test('aucun fichier JavaScript dans dist/', () => {
    const js = listFiles().filter((f) => /\.(js|mjs|cjs)$/.test(f));
    expect(
      js,
      js.length
        ? `dist/ contient du JavaScript : ${js.join(', ')}\n` +
            `C'est l'argument qui répond aux alertes Dependabot — il vient de tomber.`
        : '',
    ).toEqual([]);
  });

  test('une balise <script> par accueil qui a des bruitages, aucune ailleurs', () => {
    const noisy = new Set(homesWithSound.map(({ path }) => path));
    const offenders = listHtmlFiles().flatMap((f) => {
      const path = htmlFileToUrlPath(f);
      const found = readDistText(f).match(/<script\b[\s\S]{0,60}/gi) ?? [];
      return found.length === (noisy.has(path) ? 1 : 0) ? [] : [`${path} : ${found.join(' | ') || 'aucune'}`];
    });
    expect(
      offenders,
      offenders.length ? `Pages dont les balises <script> ne sont pas celles prévues :\n  ${offenders.join('\n  ')}` : '',
    ).toEqual([]);
  });

  for (const { path, world } of homesWithSound) {
    test(`${path} — le script est celui de src/, mot pour mot, et sans aucun paquet`, async () => {
      const { code, files } = await compiledSounds(world);
      expect(
        files.filter((f) => !f.startsWith(join(repoRoot, 'src') + sep)),
        'du code qui ne vient pas de src/ est livré au visiteur',
      ).toEqual([]);
      // `zero-external` regarde la page s'ouvrir, son coupé : il ne verrait pas une
      // adresse appelée au premier geste.
      expect(code.match(/[^\s"'`]*\/\/[^\s"'`]*/g) ?? [], 'le script nomme une adresse').toEqual([]);

      const page = readDistText(`${path.slice(1)}index.html`);
      const [, served] = /<script type="module">([\s\S]*?)<\/script>/.exec(page) ?? [];
      // Ordinaire, il arrêterait la lecture de la page jusqu'à l'arrivée de la feuille :
      // elle commençait par le menu seul, sur du vide (mesuré le 26.12).
      if (!served) throw new Error(`le script de ${path} n'est pas un module`);
      // Il tient sur une ligne de six mille lettres : on ne montre que le premier écart.
      let at = 0;
      while (at < code.length && served[at] === code[at]) at++;
      const near = (text: string) => text.slice(Math.max(0, at - 20), at + 40);
      expect(
        near(served),
        `le script de ${path} s'écarte de src/worlds/${world}/sound.ts à la lettre ${at}. Soit dist/ ` +
          "date d'avant un changement (`npm run build`), soit autre chose s'y est glissé.",
      ).toBe(near(code));
    });
  }

  test('aucun gestionnaire d\'événement en attribut inline', () => {
    // Un `onclick=` ne serait pas attrapé par la recherche de <script> mais
    // exécuterait quand même du JS chez le visiteur.
    const re = /\son(click|load|error|mouseover|focus|submit|change|input|keydown)\s*=/i;
    const offenders = listHtmlFiles().filter((f) => re.test(readDistText(f)));
    expect(
      offenders,
      offenders.length ? `Pages avec un handler inline : ${offenders.join(', ')}` : '',
    ).toEqual([]);
  });

  test('toutes les pages déclarées par le contenu sont construites', () => {
    // Garde-fou du scan lui-meme : un scan qui ne voit aucune page passerait
    // vert sans rien avoir vérifié. C'est la même précaution que la
    // précondition de largeur dans mobile-375.
    //
    // Le compte attendu est DÉRIVÉ du catalogue (lui-même dérivé de
    // `src/content/blog/`), jamais code en dur : un nombre en dur se
    // casserait à chaque paire d'articles ajoutée — le même piège que le
    // `minTestsCount` d'Allure. Dérivé, il assère quelque chose de plus fort :
    // chaque page que le contenu déclare a bien été construite, donc une
    // régression de `getStaticPaths` qui en perdrait une se voit.
    const html = listHtmlFiles();
    expect(html.length, 'aucune page construite — le scan ne vérifiait rien').toBeGreaterThan(0);

    const built = new Set(html.map((f) => `/${f.replace(/index\.html$/, '')}`));
    const missing = pages.map((p) => p.path).filter((p) => !built.has(p));
    const unexpected = [...built].filter((p) => !pages.some((x) => x.path === p));

    expect(
      { missing, unexpected },
      'écart entre les pages déclarées par le contenu et les pages construites',
    ).toEqual({ missing: [], unexpected: [] });
  });
});
