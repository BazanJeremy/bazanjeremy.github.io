/**
 * Catalogue des pages du site, DÉRIVÉ des sources — jamais codé en dur.
 *
 * Raison : un catalogue en dur se désynchronise au premier article ajouté, et
 * un test qui ne voit pas une page ne la teste pas sans rien signaler. Ici,
 * ajouter un article à `src/content/blog/` suffit pour qu'il entre dans la
 * suite.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './paths.ts';

export type Locale = 'fr' | 'en';

export interface Article {
  /** Chemin du fichier source, relatif à la racine du dépôt. */
  readonly file: string;
  /** Nom de fichier sans extension — doit égaler `slug`. */
  readonly stem: string;
  readonly lang: Locale;
  readonly slug: string;
  readonly translationSlug?: string;
  readonly title: string;
  /** Jour attendu à l'écran, `AAAA-MM-JJ` : celui du frontmatter, sinon celui de git. */
  readonly date: string;
  readonly tag: string;
  readonly excerpt: string;
  readonly linkedin?: string;
  /** Le dessin de l'article, relatif à la racine du dépôt, s'il en a un. */
  readonly drawing?: string;
  /** Mots du corps qu'on lit : ni bloc à copier, ni description d'image. */
  readonly words: number;
  /** Longueur du fichier, blocs à copier compris. */
  readonly length: number;
  readonly hasTable: boolean;
  readonly draft: boolean;
  /** URL servie, slash final compris. */
  readonly path: string;
}

export interface Page {
  /** Chemin servi, toujours avec slash final (la forme canonique). */
  readonly path: string;
  readonly lang: Locale;
  readonly kind: 'home' | 'blog-index' | 'article';
  /** L'univers de la page : chacun a son accueil, ses listes et ses articles. */
  readonly world: World;
  /** Chemin de la page équivalente dans l'autre langue, si connu. */
  readonly altPath?: string;
  /** Pour une page de liste : ce qu'elle doit montrer. */
  readonly list?: ArticleList;
  /**
   * L'adresse donnée aux moteurs de recherche, quand ce n'est pas la sienne. Les
   * univers disent tous la même chose : seul le premier est à indexer.
   */
  readonly canonical?: string;
}

export interface ArticleList {
  /** Catégorie de la liste ; absente pour la liste de tous les articles. */
  readonly tag?: string;
  readonly number: number;
  /** Nombre de cartes attendu sur cette page. */
  readonly size: number;
}

const CONTENT_DIR = join(repoRoot, 'src', 'content', 'blog');

/**
 * Le frontmatter du projet est plat : `clé: valeur`, valeur nue ou entre
 * guillemets doubles. Pas de YAML imbriqué, donc pas de dépendance YAML —
 * on reste dans la stack verrouillée.
 */
function parseFrontmatter(raw: string): Record<string, string> {
  const text = raw.replace(/\r\n/g, '\n'); // CRLF : cette machine extrait en \r\n
  const match = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!match) throw new Error('frontmatter absent ou mal délimité');

  const out: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const sep = line.indexOf(':');
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    let value = line.slice(sep + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      // Scalaire YAML entre guillemets doubles : il faut déséchapper, pas
      // seulement retirer les guillemets extérieurs. Deux titres du dépôt
      // commencent par une citation (`"\"Strong\" passwords: …"`), et sans
      // déséchappement la valeur lue garde les antislashs — ce qui faisait
      // échouer la comparaison avec le h1 rendu pour une raison qui n'avait
      // rien à voir avec le site.
      value = value
        .slice(1, -1)
        .replace(/\\(["\\/])/g, '$1')
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t');
    }
    out[key] = value;
  }
  return out;
}

/**
 * Jour d'arrivée de chaque article dans l'historique git, pour ceux qui
 * n'écrivent pas leur date. Recalculé ici par un autre chemin que
 * `src/posts.ts`, du plus ancien commit au plus récent : importer le calcul du
 * site reviendrait à le comparer à lui-même.
 */
function readArrivalDays(): Map<string, string> {
  const log = execFileSync(
    'git',
    ['log', '--reverse', '--no-renames', '--name-status', '--format=%cs', '--', 'src/content/blog'],
    { cwd: repoRoot, encoding: 'utf8' },
  );
  const days = new Map<string, string>();
  let day = '';
  for (const line of log.split('\n')) {
    const [status, file] = line.split('\t');
    if (!file) day = status || day;
    else if (status === 'A' && !days.has(file)) days.set(file, day);
  }
  return days;
}

/** Compté ligne à ligne : un autre chemin que l'expression du gabarit d'article. */
function countReadWords(raw: string): number {
  let fenced = false;
  let words = 0;
  for (const line of raw.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---/, '').split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    else if (!fenced && !line.startsWith('![')) words += line.split(/\s+/).filter(Boolean).length;
  }
  return words;
}

function readArticles(): Article[] {
  const arrivalDays = readArrivalDays();
  const today = new Date().toLocaleDateString('sv'); // article pas encore commité
  const out: Article[] = [];
  for (const lang of ['fr', 'en'] as const) {
    const dir = join(CONTENT_DIR, lang);
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.md')).sort()) {
      const raw = readFileSync(join(dir, name), 'utf8');
      const fm = parseFrontmatter(raw);
      const drawing = /^!\[.*\]\(\.\.\/images\/(.+\.svg)\)/m.exec(raw)?.[1];
      const stem = name.replace(/\.md$/, '');
      const slug = fm.slug ?? '';
      const draft = fm.draft === 'true';
      const base = lang === 'fr' ? '/blog/' : '/en/blog/';
      const file = `src/content/blog/${lang}/${name}`;
      out.push({
        file,
        stem,
        lang,
        slug,
        translationSlug: fm.translationSlug || undefined,
        title: fm.title ?? '',
        date: fm.date || arrivalDays.get(file) || today,
        tag: fm.tag ?? '',
        excerpt: fm.excerpt ?? '',
        linkedin: fm.linkedin || undefined,
        drawing: drawing && `src/content/blog/images/${drawing}`,
        words: countReadWords(raw),
        length: raw.length,
        hasTable: /^\|.*\|\s*$/m.test(raw),
        draft,
        path: `${base}${slug}/`,
      });
    }
  }
  return out;
}

/** Tous les articles, brouillons compris. */
export const allArticles: readonly Article[] = readArticles();

/** Les articles réellement construits — `draft: true` est exclu du build. */
export const articles: readonly Article[] = allArticles.filter((a) => !a.draft);

export const articlesByLang = (lang: Locale): readonly Article[] =>
  articles.filter((a) => a.lang === lang);

/**
 * Du plus récent au plus ancien, l'ordre de toutes les listes du site. Deux articles du
 * même jour se suivent par leur nom français, le même pour leurs deux versions : sinon
 * la liste anglaise les mettrait dans l'ordre inverse.
 */
export function newestFirst(lang: Locale): readonly Article[] {
  const name = (a: Article) => (a.lang === 'fr' ? a.slug : (a.translationSlug ?? a.slug));
  return [...articlesByLang(lang)].sort((a, b) => b.date.localeCompare(a.date) || (name(a) < name(b) ? -1 : 1));
}

/** Articles par page de liste, écrit en dur : l'importer du site ne vérifierait rien. */
export const PER_PAGE = 6;

/** Articles sur un accueil et au bas d'un article, en dur eux aussi : dix, et six sur un téléphone. */
export const LATEST = { wide: 10, phone: 6 } as const;

/**
 * Adresse de chaque catégorie, écrite en dur : ces URLs sont publiques, et en
 * changer casse les liens déjà partagés. Une nouvelle catégorie s'ajoute ici.
 */
const categoryPaths: Record<string, readonly [path: string, altPath: string]> = {
  'IA & QA': ['/blog/categorie/ia-qa/', '/en/blog/category/ai-qa/'],
  'Pratiques QA': ['/blog/categorie/pratiques-qa/', '/en/blog/category/qa-practice/'],
  'Fiabilité des tests': ['/blog/categorie/fiabilite-des-tests/', '/en/blog/category/test-reliability/'],
  'Sécurité & QA': ['/blog/categorie/securite-qa/', '/en/blog/category/security-qa/'],
  'AI & QA': ['/en/blog/category/ai-qa/', '/blog/categorie/ia-qa/'],
  'QA practice': ['/en/blog/category/qa-practice/', '/blog/categorie/pratiques-qa/'],
  'Test reliability': ['/en/blog/category/test-reliability/', '/blog/categorie/fiabilite-des-tests/'],
  'Security & QA': ['/en/blog/category/security-qa/', '/blog/categorie/securite-qa/'],
};

/**
 * Les univers de l'accueil, dans l'ordre du bouton. Écrits en dur eux aussi : ces
 * adresses sont publiques, et l'accueil reste sur `/`.
 */
export const worldPaths = {
  xray: ['/', '/en/'],
  guitar: ['/guitare/', '/en/guitar/'],
  japan: ['/japon/', '/en/japan/'],
  sport: ['/sport/', '/en/sport/'],
  game: ['/jeu-video/', '/en/video-game/'],
} as const;
export type World = keyof typeof worldPaths;
export const worlds = Object.keys(worldPaths) as World[];

function buildHomes(): Page[] {
  return worlds.flatMap((world) => {
    const [fr, en] = worldPaths[world];
    const variant = world !== 'xray';
    return [
      { path: fr, lang: 'fr', kind: 'home', altPath: en, world, canonical: variant ? '/' : undefined },
      { path: en, lang: 'en', kind: 'home', altPath: fr, world, canonical: variant ? '/en/' : undefined },
    ] satisfies Page[];
  });
}

/** La même page dans un univers : `/en/blog/` y devient `/en/guitar/blog/`. */
export function inWorld(world: World, path: string): string {
  const [fr, en] = worldPaths[world];
  return path.startsWith('/en/') ? en + path.slice('/en/'.length) : fr + path.slice('/'.length);
}

/** Les listes des Rayons X. */
function buildLists(lang: Locale): Page[] {
  const posts = articlesByLang(lang);
  const index = lang === 'fr' ? ['/blog/', '/en/blog/'] : ['/en/blog/', '/blog/'];
  const out: Page[] = [];
  for (const tag of [undefined, ...new Set(posts.map((a) => a.tag))]) {
    const [path, altPath] = tag === undefined ? index : (categoryPaths[tag] ?? []);
    if (!path) {
      throw new Error(
        `catégorie inconnue : « ${tag} ». Une faute de frappe dans un article, ou une ` +
          'nouvelle catégorie à ajouter à `categoryPaths` (tests/fixtures/pages.ts).',
      );
    }
    let left = posts.filter((a) => tag === undefined || a.tag === tag).length;
    for (let number = 1; number === 1 || left > 0; number++, left -= PER_PAGE) {
      const suffix = number === 1 ? '' : `page/${number}/`;
      out.push({
        path: path + suffix,
        lang,
        kind: 'blog-index',
        world: 'xray',
        altPath: altPath + suffix,
        list: { tag, number, size: Math.min(left, PER_PAGE) },
      });
    }
  }
  return out;
}

function buildPages(): Page[] {
  const blog: Page[] = [...buildLists('fr'), ...buildLists('en')];
  for (const a of articles) {
    const otherBase = a.lang === 'fr' ? '/en/blog/' : '/blog/';
    blog.push({
      path: a.path,
      lang: a.lang,
      kind: 'article',
      world: 'xray',
      altPath: a.translationSlug ? `${otherBase}${a.translationSlug}/` : undefined,
    });
  }
  const variants = worlds
    .filter((world) => world !== 'xray')
    .flatMap((world) =>
      blog.map((p) => ({
        ...p,
        world,
        path: inWorld(world, p.path),
        altPath: p.altPath && inWorld(world, p.altPath),
        canonical: p.path,
      })),
    );
  return [...buildHomes(), ...blog, ...variants];
}

/** Toutes les pages servies, en forme canonique (slash final). */
export const pages: readonly Page[] = buildPages();

/**
 * Celles que les contrôles ouvrent une par une dans un navigateur : les accueils, et le
 * blog des Rayons X. Le blog des quatre autres univers dit la même chose, au mot et au
 * lien près : c'est `gate/blog-worlds` qui le prouve, sur chacune de ses pages. Tout
 * ouvrir à chaque contrôle quadruplerait la durée du gate pour relire les mêmes textes.
 */
export const openedPages: readonly Page[] = pages.filter((p) => p.kind === 'home' || !p.canonical);

/**
 * Et dans chacun des cinq univers, une page de chaque forme, pour ce qui dépend de
 * l'habillage : une liste entre deux autres, une liste d'un seul article, l'article le
 * plus long (blocs à copier, encadrés à ouvrir) et celui qui a un tableau.
 */
const longest = articlesByLang('fr').reduce((a, b) => (b.length > a.length ? b : a));
const shapes = [
  pages.find((p) => p.list?.number === 2)?.path,
  pages.find((p) => p.list?.size === 1)?.path,
  longest.path,
  articlesByLang('fr').find((a) => a.hasTable)?.path,
];
export const samplePages: readonly Page[] = pages.filter((p) => shapes.includes(p.canonical ?? p.path));
