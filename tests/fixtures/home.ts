/**
 * Les états de l'accueil. La page n'a pas de script : chaque état est une case
 * cochée, que la feuille de style lit.
 *
 * Les contrôles qui valent partout (axe, textes lisibles) les parcourent par ici.
 * Que chaque geste mène bien à son état est vérifié par `gate/home-states`.
 */
import { expect, type Page } from '@playwright/test';
import { repos } from './i18n.ts';
import { pages } from './pages.ts';

export const homes = pages.filter((p) => p.kind === 'home');

export interface HomeState {
  readonly name: string;
  /** Les `id` des cases à cocher, dans l'ordre. */
  readonly boxes: readonly string[];
}

export const homeStates: readonly HomeState[] = [
  { name: 'au repos', boxes: [] },
  { name: 'sac scanné', boxes: ['scan'] },
  { name: 'bug trouvé', boxes: ['scan', 'bug'] },
  { name: 'autre outil choisi', boxes: [`tool-${repos('fr').at(-1)?.name}`] },
  { name: 'déclaration complète', boxes: ['stamp-2', 'stamp-3'] },
  { name: 'porte ouverte', boxes: ['door'] },
];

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
