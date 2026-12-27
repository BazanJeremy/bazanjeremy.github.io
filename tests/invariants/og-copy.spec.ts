/**
 * GATE — bloquant. Sans navigateur.
 *
 * Risque : probabilité basse × impact HAUT, pour une raison précise.
 *
 * Les cartes Open Graph incrustent leur texte DANS LES PIXELS du PNG. Aucun
 * scan de texte, aucun `grep`, aucune relecture de la copy ne peut donc voir ce
 * qu'elles disent. C'est exactement par là que la ligne rouge du vocabulaire a
 * fui : un mot interdit a survécu à une purge complète du site pendant près de
 * deux mois, dans une image, visible seulement par quelqu'un qui partageait un
 * lien.
 *
 * Cette spec scanne donc le GÉNÉRATEUR : le texte des deux cartes de l'accueil et
 * la mise en page. L'image d'un article incruste son titre, que `gate/vocabulary`
 * lit déjà sur la page.
 *
 * Reste à savoir si chaque image montre bien l'état actuel. Le générateur, lancé à
 * la main et jamais par le build, y écrit l'empreinte du texte, du dessin et de la
 * mise en page ; `og-cards.mjs` la recalcule ici.
 *
 * CE QUE ÇA NE PROUVE PAS : que les pixels sont les bons. Un PNG retouché à la main
 * garderait son empreinte, et une police ou une image du site remplacée n'y change
 * rien. Régénérer puis comparer demanderait un rendu identique d'une machine à
 * l'autre, ce que personne ne promet.
 */
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { requireDist } from '../fixtures/dist.ts';
import { repoRoot } from '../fixtures/paths.ts';
import { articles } from '../fixtures/pages.ts';
import { scan, formatFindings, type Finding } from '../helpers/vocabulary.ts';

const GENERATOR = 'scripts/og-image.mjs';
/** Le générateur, les textes des cartes et leur mise en page. */
const SOURCES = [GENERATOR, 'scripts/og-cards.mjs', 'scripts/og-image.html'];
const illustrated = articles.filter((a) => a.drawing);

test.describe('Copy des cartes Open Graph', () => {
  test('le générateur existe toujours à l\'emplacement attendu', () => {
    expect(
      SOURCES.filter((file) => !existsSync(join(repoRoot, file))),
      `fichiers absents : les PNG ne seraient plus régénérables, et cette spec ne ` +
        `vérifierait plus rien`,
    ).toEqual([]);
  });

  for (const file of SOURCES) {
    test(`aucun mot de la liste rouge dans ${file}`, () => {
      const src = readFileSync(join(repoRoot, file), 'utf8').replace(/\r\n/g, '\n');

      // On écarte les lignes de commentaire plutôt que d'extraire les littéraux
      // par expression régulière : un commentaire peut légitimement nommer la
      // règle (comme le fait l'en-tête de cette spec), et une regex
      // d'extraction de chaînes JS correcte est plus fragile que ce qu'elle
      // apporte ici. Ce qui compte est scanné : les lignes de code.
      const codeLines = src
        .split('\n')
        .map((text, i) => ({ text, line: i + 1 }))
        .filter(({ text }) => {
          const t = text.trim();
          return t.length > 0 && !t.startsWith('//') && !t.startsWith('*') && !t.startsWith('/*');
        });

      expect(
        codeLines.length,
        `aucune ligne de code trouvée dans ${file} — le scan ne vérifiait rien`,
      ).toBeGreaterThan(0);

      const findings: Finding[] = codeLines.flatMap(({ text, line }) =>
        scan(text, `${file}:${line}`),
      );

      expect(
        findings,
        findings.length
          ? `Vocabulaire interdit dans la copy des cartes Open Graph — ` +
              `il finira incrusté dans les pixels, où aucun grep ne le trouvera :\n\n` +
              formatFindings(findings)
          : '',
      ).toEqual([]);
    });
  }

  test('chaque article illustré a son image, et aucune autre ne traîne', () => {
    expect(
      readdirSync(join(repoRoot, 'public', 'og')).sort(),
      `public/og ne correspond pas aux articles illustrés : relancer \`npm run build && node ${GENERATOR}\`, ` +
        `et supprimer l'image d'un article renommé ou sans dessin`,
    ).toEqual(illustrated.map((a) => `${a.slug}.png`).sort());
  });

  test('chaque image porte le texte, le dessin et la mise en page actuels', async () => {
    requireDist(); // les dessins des cartes sont ceux du site construit
    const { cards } = await import('../../scripts/og-cards.mjs');
    expect(cards.map(({ file }) => file).sort(), 'une carte par langue, puis une par article illustré').toEqual(
      ['og-image.png', 'og-image-en.png', ...illustrated.map((a) => `og/${a.slug}.png`)].sort(),
    );
    const stale = cards.filter(
      ({ file, fingerprint }) => !readFileSync(join(repoRoot, 'public', file), 'latin1').includes(fingerprint),
    );
    expect(
      stale.map(({ file }) => file),
      `images périmées : relancer \`npm run build && node ${GENERATOR}\``,
    ).toEqual([]);
  });
});
