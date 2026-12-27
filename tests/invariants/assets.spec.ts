/**
 * GATE — bloquant. Sans navigateur.
 *
 * Risque : probabilité basse × impact moyen.
 *
 * Tout ce que la page référence doit exister dans `dist/`. Un 404 sur une
 * police n'empêche pas la page de s'afficher — elle tombe simplement sur une
 * police système, ce qui change tout le rendu sans rien casser.
 *
 * Les images Open Graph ont un contrat documenté : 1200×630, sans canal alpha
 * (le générateur applique `.flatten()`). Il est lu directement dans l'en-tête
 * IHDR du PNG — quatre champs à des positions fixes, donc aucune bibliothèque
 * image n'est nécessaire. Mesuré le 27.12 : 1200×630, 8 bits, type couleur 3
 * (une palette de 256 couleurs), 78 à 113 Ko par article, 264 pour les accueils.
 */
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { distDir, listFiles, listHtmlFiles, readDistText, requireDist } from '../fixtures/dist.ts';
import { articles, pages } from '../fixtures/pages.ts';

const OG_IMAGES = [
  'og-image.png',
  'og-image-en.png',
  ...articles.filter((a) => a.drawing).map((a) => `og/${a.slug}.png`),
];
/** Chaque univers précharge ses deux polices, et pas celles des autres : les mêmes sur son blog. */
const FONTS = {
  xray: ['fonts/gasoek-one-latin-400-normal.woff2', 'fonts/martian-mono-latin-wdth-wght-normal.woff2'],
  guitar: ['fonts/six-caps-latin-400-normal.woff2', 'fonts/league-gothic-latin-400-normal.woff2'],
  japan: ['fonts/sirin-stencil-latin-400-normal.woff2', 'fonts/shippori-mincho-b1-latin-800-normal.woff2'],
  sport: ['fonts/sofia-sans-extra-condensed-latin-900-italic.woff2', 'fonts/sofia-sans-latin-600-normal.woff2'],
  game: ['fonts/jersey-15-latin-400-normal.woff2', 'fonts/jersey-25-latin-400-normal.woff2'],
} as const;

/** Type couleur PNG 3 = une palette. Elle n'est opaque que sans morceau `tRNS`. */
const PNG_PALETTE = 3;

interface PngHeader {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  readonly colorType: number;
  readonly transparent: boolean;
  readonly bytes: number;
}

function readPngHeader(relPath: string): PngHeader {
  const b = readFileSync(join(distDir, relPath));
  expect(b.subarray(0, 8).toString('hex'), `${relPath} n'est pas un PNG`).toBe('89504e470d0a1a0a');
  expect(b.subarray(12, 16).toString('ascii'), `${relPath} : premier chunk inattendu`).toBe('IHDR');
  return {
    width: b.readUInt32BE(16),
    height: b.readUInt32BE(20),
    bitDepth: b[24],
    colorType: b[25],
    transparent: b.includes('tRNS', 0, 'latin1'),
    bytes: b.length,
  };
}

test.describe('Assets', () => {
  test.beforeAll(() => requireDist());

  test('les polices auto-hébergées sont présentes', () => {
    const missing = Object.values(FONTS)
      .flat()
      .filter((f) => !existsSync(join(distDir, f)));
    expect(
      missing,
      missing.length
        ? `Polices absentes : ${missing.join(', ')}\n` +
            `La page tomberait silencieusement sur une police système.`
        : '',
    ).toEqual([]);
  });

  test('chaque page précharge ses deux polices, avec crossorigin', () => {
    // Un `preload` de police sans `crossorigin` est téléchargé DEUX FOIS :
    // une fois par le preload, une fois par `@font-face`. Défaut classique et
    // invisible. Une police préchargée pour rien l'est tout autant.
    const problems: string[] = [];
    for (const p of pages) {
      const tags = [
        ...readDistText(`${p.path.slice(1)}index.html`).matchAll(/<link\b[^>]*rel="preload"[^>]*>/gi),
      ]
        .map((m) => m[0])
        .filter((tag) => /as="font"/i.test(tag));
      const found = tags.map((tag) => /href="\/([^"]+)"/i.exec(tag)?.[1] ?? tag).sort();
      const wanted = [...FONTS[p.world]].sort();
      if (found.join() !== wanted.join()) problems.push(`${p.path} précharge ${found.join(', ') || 'rien'}`);
      for (const tag of tags) {
        if (!/crossorigin/i.test(tag)) problems.push(`${p.path} : sans crossorigin, ${tag}`);
      }
    }
    expect(problems, problems.length ? `Preloads de police :\n  ${problems.join('\n  ')}` : '').toEqual(
      [],
    );
  });

  test('les feuilles de style ne pointent que des fichiers servis', () => {
    // `url(…)` échappe au contrôle des pages : une police ou une image absente
    // se remplace sans rien dire.
    const urls = listFiles()
      .filter((f) => f.endsWith('.css'))
      .flatMap((f) =>
        // Entière, guillemets compris : un dessin écrit dans la feuille a ses propres `url(…)`.
        [...readDistText(f).matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')]*))/g)].map((m) => ({ sheet: f, url: m[1] ?? m[2] ?? m[3] })),
      )
      .filter(({ url }) => !url.startsWith('data:'));
    expect(urls.length, 'aucun `url()` lu : le contrôle serait vide').toBeGreaterThan(0);

    const missing = urls
      .filter(({ sheet, url }) => !existsSync(join(distDir, url.startsWith('/') ? url : join(sheet, '..', url))))
      .map(({ sheet, url }) => `${url} (dans ${sheet})`);
    expect(missing, missing.length ? `Fichiers absents :\n  ${missing.join('\n  ')}` : '').toEqual([]);
  });

  test('le favicon et les images Open Graph existent', () => {
    const missing = ['favicon.svg', ...OG_IMAGES].filter((f) => !existsSync(join(distDir, f)));
    expect(missing, missing.length ? `Absents de dist/ : ${missing.join(', ')}` : '').toEqual([]);
  });

  for (const img of OG_IMAGES) {
    test(`${img} respecte le contrat 1200×630 sans alpha`, () => {
      const h = readPngHeader(img);
      expect({ width: h.width, height: h.height }, `${img} : dimensions hors contrat`).toEqual({
        width: 1200,
        height: 630,
      });
      expect(
        { colorType: h.colorType, transparent: h.transparent },
        `${img} : le générateur doit appliquer .flatten(), pour qu'il ne reste aucune transparence`,
      ).toEqual({ colorType: PNG_PALETTE, transparent: false });
      expect(h.bitDepth).toBe(8);
      // Borne large : on surveille un dérapage d'ordre de grandeur, pas
      // quelques kilo-octets de compression.
      expect(h.bytes, `${img} fait ${Math.round(h.bytes / 1024)} Ko`).toBeLessThan(300 * 1024);
    });
  }

  test('chaque morceau de dessin pointé par une page existe', () => {
    // `<use href="/x.svg#i3">` : un fichier renommé, ou un `id` de moins, et le dessin manque
    // sans une erreur. Le contrôle suivant ne lit pas les adresses qui ont une ancre.
    const ids = new Map<string, Set<string>>();
    const idsOf = (file: string) => {
      const known =
        ids.get(file) ??
        new Set(
          existsSync(join(distDir, file)) ? [...readDistText(file).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]) : [],
        );
      ids.set(file, known);
      return known;
    };
    const uses = listHtmlFiles().flatMap((page) =>
      [...readDistText(page).matchAll(/<use\b[^>]*?href="\/([^"#]+)#([^"]+)"/g)].map((m) => ({ page, file: m[1], id: m[2] })),
    );
    expect(uses.length, 'aucun `<use>` lu : le contrôle serait vide').toBeGreaterThan(0);
    const missing = new Set(uses.filter(({ file, id }) => !idsOf(file).has(id)).map(({ page, file, id }) => `/${file}#${id} (dans ${page})`));
    expect([...missing], missing.size ? `Dessins absents :\n  ${[...missing].join('\n  ')}` : '').toEqual([]);
  });

  test('aucune page ne référence un asset local absent', () => {
    // L'origine du site est optionnelle dans le motif : un article peut lier un
    // fichier par son URL absolue (`https://bazanjeremy.github.io/x.txt`), et
    // ce lien-là échappait à tous les contrôles.
    const LOCAL =
      /(?:src|href)="(?:https:\/\/bazanjeremy\.github\.io)?(\/[^"#?]+\.[a-z0-9]{2,5})"/gi;
    const missing = new Set<string>();
    for (const f of listHtmlFiles()) {
      const html = readDistText(f);
      for (const m of html.matchAll(LOCAL)) {
        const rel = m[1].replace(/^\//, '');
        if (!existsSync(join(distDir, rel))) missing.add(`${m[1]} (référencé par ${f})`);
      }
    }
    expect(
      [...missing],
      missing.size ? `Assets référencés mais absents :\n  ${[...missing].join('\n  ')}` : '',
    ).toEqual([]);
  });
});
