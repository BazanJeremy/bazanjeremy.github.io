/**
 * Les états de chaque univers de l'accueil. Aucun script n'y touche, pas même celui
 * des bruitages : un état est une case cochée, que la feuille de style lit.
 *
 * Les contrôles qui valent partout (axe, textes lisibles) les parcourent par ici.
 * Que chaque geste mène bien à son état est vérifié par `gate/world-<univers>`.
 */
import { expect, type Page } from '@playwright/test';
import { repos } from './i18n.ts';
import { pages, type Page as SitePage, type World } from './pages.ts';

export type Home = SitePage & { readonly world: World };

export const homes = pages.filter((p): p is Home => p.world !== undefined);
export const homesOf = (world: World): readonly Home[] => homes.filter((p) => p.world === world);

export interface HomeState {
  readonly name: string;
  /** Les `id` des cases à cocher, dans l'ordre. */
  readonly boxes: readonly string[];
  /** Le geste change des mots, et rien ne bouge. */
  readonly still?: true;
}

const tools = repos('fr').map(({ name }) => `tool-${name}`);

export const homeStates: Readonly<Record<World, readonly HomeState[]>> = {
  xray: [
    { name: 'au repos', boxes: [] },
    { name: 'sac scanné', boxes: ['scan'] },
    { name: 'bug trouvé', boxes: ['scan', 'bug'] },
    { name: 'autre outil choisi', boxes: tools.slice(-1) },
    { name: 'déclaration complète', boxes: ['stamp-2', 'stamp-3'] },
    { name: 'porte ouverte', boxes: ['door'] },
  ],
  guitar: [
    { name: 'au repos', boxes: [] },
    { name: 'corde accordée', boxes: ['tune'] },
    { name: 'une rosace éclairée', boxes: tools.slice(-1) },
    { name: 'morceau joué', boxes: ['play'] },
    { name: 'accord gratté', boxes: ['strum'] },
  ],
  japan: [
    { name: 'au repos', boxes: [] },
    { name: 'un bain', boxes: ['bath-1'] },
    { name: 'trois bains', boxes: ['bath-1', 'bath-2', 'bath-3'] },
    { name: 'un autre pan poussé', boxes: tools.slice(-1) },
    { name: 'gare précédente', boxes: ['stop-1'] },
    { name: 'gare suivante', boxes: ['stop-3'] },
    { name: 'toile écartée', boxes: ['part'] },
  ],
  sport: [
    { name: 'au repos', boxes: [] },
    { name: 'planche tenue', boxes: ['hold'] },
    { name: 'un autre membre', boxes: tools.slice(-1) },
    { name: 'point précédent', boxes: ['point-1'] },
    { name: 'point suivant', boxes: ['point-3'] },
    { name: 'perche saisie', boxes: ['bar'] },
  ],
  game: [
    { name: 'au repos', boxes: [] },
    { name: 'feu allumé', boxes: ['fire'] },
    { name: 'une arme choisie', boxes: tools.slice(-1) },
    { name: 'bug vaincu', boxes: tools },
    { name: 'carte éclairée', boxes: ['step-1', 'step-2', 'step-3'] },
    { name: 'trois fois non', boxes: ['no-3'], still: true },
    { name: 'accueilli', boxes: ['yes'] },
  ],
};

/** Coche au clavier : ces cases sont hors de vue, mais on les atteint toutes. */
export async function putHomeIn(page: Page, { boxes }: HomeState): Promise<void> {
  for (const id of boxes) {
    await page.locator(`#${id}`).press('Space');
    await expect(page.locator(`#${id}`), `la case #${id} ne se coche pas au clavier`).toBeChecked();
  }
}

/**
 * L'opacité réelle, parents compris, de ce que le sélecteur désigne : la plus
 * faible s'il y en a plusieurs, 0 s'il n'y en a pas. `toBeVisible` ne la regarde
 * pas : pour lui, un texte à opacité 0 est visible.
 */
export function opacityOf(page: Page, selector: string): Promise<number> {
  return page.evaluate((sel) => {
    const values = [...document.querySelectorAll(sel)].map((found) => {
      let value = 1;
      for (let el: Element | null = found; el; el = el.parentElement) {
        value *= Number(getComputedStyle(el).opacity);
      }
      return value;
    });
    return values.length ? Math.min(...values) : 0;
  }, selector);
}
