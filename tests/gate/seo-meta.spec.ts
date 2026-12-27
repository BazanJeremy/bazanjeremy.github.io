/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen-haut.
 *
 * `Head.astro` calcule canonical, hreflang, OG et Twitter pour toutes les pages à
 * partir de `Astro.url` et de `lang`. Une régression y est invisible au rendu :
 * la page s'affiche parfaitement et c'est le partage sur un réseau, ou
 * l'indexation, qui casse — donc personne ne le voit avant longtemps.
 *
 * Le cas des images Open Graph mérite une mention : un article illustré a la
 * sienne, les autres pages prennent la carte de leur langue, et le texte y est
 * INCRUSTÉ DANS LES PIXELS. Servir l'image FR sur une page EN est donc un
 * défaut invisible à tout scan de texte.
 */
import { test, expect } from '@playwright/test';
import { articles, openedPages } from '../fixtures/pages.ts';
import { dict } from '../fixtures/i18n.ts';

const SITE = 'https://bazanjeremy.github.io';

const meta = (page: import('@playwright/test').Page, selector: string) =>
  page.locator(selector).getAttribute('content');

/**
 * Date de publication attendue, DÉRIVÉE du catalogue — jamais recopiée.
 * C'est un jour `AAAA-MM-JJ`, écrit dans le frontmatter ou lu dans git, que le
 * site sert à minuit UTC : `toISOString()` est donc la forme servie.
 */
const publishedByPath = new Map(
  articles.map((a) => [a.path, new Date(a.date).toISOString()]),
);

/** Image de partage des articles qui ont un dessin : une par article et par langue. */
const shareImageByPath = new Map(
  articles.filter((a) => a.drawing).map((a) => [a.path, `/og/${a.slug}.png`]),
);

test.describe('Métadonnées SEO et Open Graph', () => {
  for (const p of openedPages) {
    test(`${p.path}`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });

      // `lang` de la racine, cohérent avec le chemin.
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);

      // Canonical : absolue, bon domaine, slash final. Un univers de l'accueil donne
      // l'adresse de l'accueil de sa langue : ce sont cinq mises en scène d'un même contenu.
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical, 'canonical absente').toBeTruthy();
      expect(canonical).toBe(`${SITE}${p.canonical ?? p.path}`);

      // og:url, elle, est toujours la page partagée : qui partage un univers y ramène.
      expect(await meta(page, 'meta[property="og:url"]')).toBe(`${SITE}${p.path}`);

      // Image OG : celle de l'article s'il a un dessin, sinon la carte de la
      // locale. Dans les deux cas, le texte est incrusté dans le PNG.
      const ogImage = await meta(page, 'meta[property="og:image"]');
      const expectedImage =
        shareImageByPath.get(p.path) ?? (p.lang === 'en' ? '/og-image-en.png' : '/og-image.png');
      expect(ogImage, `image OG inattendue sur ${p.path}, en locale ${p.lang}`).toBe(
        `${SITE}${expectedImage}`,
      );

      // og:locale, depuis le dictionnaire plutôt qu'un littéral recopié.
      expect(await meta(page, 'meta[property="og:locale"]')).toBe(dict[p.lang].meta.og_locale);

      // og:type dérivé du `kind` du catalogue, donc asséré DANS LES DEUX
      // SENS : un article doit dire `article`, et une page qui n'en est pas
      // une doit rester `website`. C'était un `test.fail()` sur un seul
      // article jusqu'au 09.10 — il ne voyait ni les 21 autres, ni la
      // régression inverse, et il fallait penser à retirer le marqueur.
      const expectedOgType = p.kind === 'article' ? 'article' : 'website';
      expect(
        await meta(page, 'meta[property="og:type"]'),
        `og:type doit valoir « ${expectedOgType} » sur une page de type « ${p.kind} »`,
      ).toBe(expectedOgType);

      // `article:published_time`, que `og:type: article` appelle normalement.
      // Asséré DANS LES DEUX SENS pour la même raison qu'`og:type` : un
      // article doit la porter, et une page qui n'en est pas une ne doit pas
      // l'inventer. La valeur vient du catalogue, pas d'un littéral.
      const published = page.locator('meta[property="article:published_time"]');
      if (p.kind === 'article') {
        const expected = publishedByPath.get(p.path);
        expect(expected, `aucune date au catalogue pour ${p.path}`).toBeDefined();
        await expect(
          published,
          `article:published_time manque sur ${p.path}, alors qu'og:type y vaut « article »`,
        ).toHaveCount(1);
        expect(
          await published.getAttribute('content'),
          `article:published_time n'est pas la date attendue sur ${p.path}`,
        ).toBe(expected);
      } else {
        await expect(
          published,
          `article:published_time sur ${p.path}, qui est de type « ${p.kind} » et non un article`,
        ).toHaveCount(0);
      }

      // AUCUNE page ne sert `article:modified_time`, et c'est une DÉCISION,
      // pas un oubli : le dépôt n'a aucune source de vérité pour une date de
      // modification (le schéma de contenu porte `date` et rien d'autre).
      // La dériver de `date` affirmerait une modification qu'on ne connaît
      // pas, et la tirer du mtime git la ferait bouger à chaque reformatage.
      // Cette assertion est là pour qu'on ne la fabrique pas plus tard.
      await expect(
        page.locator('meta[property="article:modified_time"]'),
        `article:modified_time sur ${p.path} : aucune donnée du dépôt ne permet de l'affirmer`,
      ).toHaveCount(0);

      // Titre et description non vides.
      expect((await page.title()).trim().length, 'titre vide').toBeGreaterThan(0);
      expect(
        ((await meta(page, 'meta[name="description"]')) ?? '').trim().length,
        'description vide',
      ).toBeGreaterThan(0);

      // Carte Twitter cohérente avec OG.
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
      expect(await meta(page, 'meta[name="twitter:image"]')).toBe(ogImage);
    });
  }

  test('les titres sont uniques sur toutes les pages', async ({ page }) => {
    test.slow(); // toutes les pages à la suite : plus de 30 s pour WebKit sous Linux
    // Deux pages au même titre, et un moteur en choisit une : l'autre
    // disparaît des résultats sans que rien ne le signale.
    const byTitle = new Map<string, string[]>();
    for (const p of openedPages) {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      const t = await page.title();
      byTitle.set(t, [...(byTitle.get(t) ?? []), p.path]);
    }
    const dupes = [...byTitle.entries()]
      .filter(([, paths]) => paths.length > 1)
      .map(([t, paths]) => `« ${t} » : ${paths.join(', ')}`);

    expect(dupes, dupes.length ? `Titres en doublon :\n  ${dupes.join('\n  ')}` : '').toEqual([]);
  });

  test('les trois hreflang sont présents et cohérents', async ({ page }) => {
    test.slow(); // toutes les pages à la suite : plus de 30 s pour WebKit sous Linux
    // Le détail du chaînage est couvert par `i18n-toggle`. Ici on vérifie
    // seulement que les trois balises existent partout : une seule manquante
    // et le signal de langue devient ambigu pour les moteurs. Une page qui donne une
    // autre adresse que la sienne n'en porte aucune : elles la proposeraient à l'index.
    const incomplete: string[] = [];
    for (const p of openedPages) {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      for (const h of ['fr', 'en', 'x-default']) {
        const n = await page.locator(`link[rel="alternate"][hreflang="${h}"]`).count();
        if (n !== (p.canonical ? 0 : 1)) incomplete.push(`${p.path} : ${n} balise(s) hreflang="${h}"`);
      }
    }
    expect(incomplete, incomplete.length ? `hreflang incomplets :\n  ${incomplete.join('\n  ')}` : '')
      .toEqual([]);
  });
});
