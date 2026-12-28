/**
 * GATE — bloquant. Projet `gate-mobile` (viewport 375×667).
 *
 * Risque : probabilité moyenne × impact haut.
 *
 * Automatise le contrôle fait à la main à chaque PR du projet — et encode LE
 * PIÈGE DE MESURE comme précondition.
 *
 * Historique : lors d'une tâche précédente, l'outil d'émulation a répondu
 * « Viewport set to 375x812 » sans que l'émulation soit appliquée. La mesure a
 * été prise à 785px et rapportée comme un contrôle à 375px. Un test qui ne
 * vérifierait que l'absence de débordement passerait pour exactement la même
 * mauvaise raison : à 1280px, rien ne déborde. D'où la première assertion, qui
 * relit la largeur réelle DANS LA MÊME MESURE que le débordement.
 *
 * Deux défauts distincts, donc deux contrôles — et le second a été ajouté
 * APRÈS avoir constaté que le premier ne suffit pas :
 *
 *  1. `scrollWidth > clientWidth` — la page défile horizontalement.
 *  2. du texte peint AU-DELÀ du viewport sans que la page défile. Le contenu
 *     est alors simplement inatteignable, et le contrôle (1) ne le voit pas.
 *     Mesuré le 07.10 : c'était le cas sur 2 des 26 pages (voir plus bas).
 *
 * Le contrôle (2) porte sur les rectangles du TEXTE (via `Range`), pas sur ceux
 * des éléments. Une première version mesurait les éléments et signalait deux
 * faux positifs : un décor qui déborde volontairement et est rogné
 * (`aria-hidden`, la page ne défile pas), et les boîtes internes d'un tableau, dont le rectangle est plus large que le tableau lui-même alors
 * que celui-ci tient dans le viewport. Mesurer le texte visible répond à la
 * vraie question : ce texte est-il atteignable ?
 *
 * ET C'EST CETTE QUESTION QUI A FAIT TOMBER UNE LISTE D'EXCEPTIONS (09.10).
 * Le contrôle (2) portait une liste `KNOWN_TEXT_OVERFLOW` de deux pages, au
 * motif que la 3e colonne de leur tableau était « ni visible ni accessible par
 * défilement ». C'était une déduction, et la mesure l'a démentie : le tableau
 * était un scrollport qui défilait pour de bon (`scrollWidth` 433 contre
 * `clientWidth` 327, `scrollLeft` poussé à 106 ramenant la colonne dans le
 * viewport). Le défaut réel était que ce scrollport avait `tabIndex` à -1,
 * donc personne au clavier ne pouvait l'atteindre.
 *
 * Un texte dans un scrollport dépasse donc le viewport SANS être inatteignable
 * — c'est la définition d'un scrollport. Le contrôle exclut maintenant ces
 * textes par une RÈGLE, et non par une liste de chemins : si l'ancêtre défile
 * horizontalement et que son propre rectangle tient dans le viewport, le texte
 * est atteignable en défilant. Que ce défilement soit possible AU CLAVIER est
 * vérifié juste en dessous, et la structure qui le permet par
 * `invariants/scrollable-tables.spec.ts`.
 */
import { test, expect } from '@playwright/test';
import { readDistText } from '../fixtures/dist.ts';
import { homes, homeStates, putHomeIn } from '../fixtures/home.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';
import { openedPages, pages, worlds } from '../fixtures/pages.ts';

const EXPECTED_WIDTH = 375;

/** Ce qui dépasse de la largeur de l'écran, et qu'aucun défilement n'amène dedans. */
const outOfReach = (limit: number): string[] => {
  const { scrollWidth } = document.documentElement;
  const out = scrollWidth > limit ? [`la page défile : ${scrollWidth}px`] : [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node.textContent?.trim();
    if (!text) continue;
    const el = node.parentElement;
    // Le décor est exclu : il déborde volontairement et est rogné. Un texte
    // réservé aux lecteurs d'écran aussi, ou caché en attendant son geste : ni l'un
    // ni l'autre n'est peint. Une fois montré, `home-content` vérifie sa place.
    if (!el || el.closest('[aria-hidden="true"], .visually-hidden')) continue;
    if (!el.checkVisibility({ visibilityProperty: true })) continue;

    // Un texte dans un scrollport horizontal est ATTEIGNABLE en
    // défilant : son dépassement est la définition du scrollport, pas un
    // défaut. On ne l'exclut qu'à deux conditions mesurées — l'ancêtre
    // défile réellement, et son propre rectangle tient dans le viewport,
    // sans quoi défiler ne suffirait pas à amener le texte dedans.
    let scrollport: HTMLElement | null = el;
    let atteignable = false;
    while (scrollport && scrollport !== document.body) {
      const style = getComputedStyle(scrollport);
      const defile =
        /(auto|scroll)/.test(style.overflowX) &&
        scrollport.scrollWidth > scrollport.clientWidth;
      if (defile) {
        const box = scrollport.getBoundingClientRect();
        if (box.left >= -1 && box.right <= limit + 1) atteignable = true;
        break;
      }
      scrollport = scrollport.parentElement;
    }
    if (atteignable) continue;

    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0) continue;
    if (rect.right > limit + 1) {
      out.push(`<${el.tagName.toLowerCase()}> jusqu'à ${Math.round(rect.right)}px : « ${text.slice(0, 40)} »`);
    }
  }
  return out.slice(0, 3);
};

test.describe('Mobile 375px', () => {
  for (const p of openedPages) {
    test(`${p.path} — la page ne défile pas horizontalement`, async ({ page }) => {
      await gotoStyled(page, p.path);

      // Une seule évaluation : la largeur constatée et le débordement viennent
      // du même instant, donc l'une valide l'autre.
      const m = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
      }));

      expect(
        m.clientWidth,
        `l'émulation de viewport n'a pas été appliquée (largeur réelle ${m.clientWidth}px) — ` +
          `la mesure de débordement qui suit ne vaudrait rien`,
      ).toBe(EXPECTED_WIDTH);

      expect(
        m.scrollWidth,
        `débordement horizontal : le document mesure ${m.scrollWidth}px dans ${m.clientWidth}px`,
      ).toBeLessThanOrEqual(m.clientWidth);

      expect(m.bodyScrollWidth, 'le body déborde du viewport').toBeLessThanOrEqual(m.clientWidth);
    });
  }

  // Toutes les pages, dans chaque univers : c'est sa feuille qui décide de ce qui dépasse.
  for (const world of worlds) {
    for (const lang of ['fr', 'en'] as const) {
      const own = pages.filter((p) => p.world === world && p.lang === lang);
      test(`${own[0].path} et son blog — aucun texte hors d'atteinte`, async ({ page }) => {
        test.slow(); // toutes les pages d'un univers dans un seul test
        const offenders: string[] = [];
        for (const { path } of own) {
          await gotoStyled(page, path);
          const found = await page.evaluate(outOfReach, EXPECTED_WIDTH);
          if (found.length) offenders.push(`${path} :\n    ${found.join('\n    ')}`);
        }
        expect(offenders, offenders.join('\n  ')).toEqual([]);
      });
    }
  }

  test('la région défilable d\'un tableau est atteignable au clavier', async ({ page }) => {
    // Le défaut réel derrière l'ancienne liste d'exceptions. Mesuré le 09.10 :
    // le scrollport défilait déjà, mais `tabIndex` valait -1, donc la dernière
    // colonne était hors d'atteinte pour qui navigue au clavier (WCAG 2.1.1).
    //
    // Les pages testées sont DÉRIVÉES du contenu, pas codées en dur, et dans chaque
    // univers : sa feuille décide de ce qui défile, la région ou le tableau dedans.
    const withTable = pages.map((p) => p.path).filter((path) => readDistText(`${path.slice(1)}index.html`).includes('table-scroll'));
    const scrolled: string[] = [];

    for (const path of withTable) {
      await gotoStyled(page, path);
      const region = page.locator('.prose .table-scroll').first();

      const avant = await region.evaluate((el) => ({
        tabIndex: el.tabIndex,
        role: el.getAttribute('role'),
        nom: el.getAttribute('aria-label'),
        defile: el.scrollWidth > el.clientWidth,
        scrollLeft: el.scrollLeft,
        doubleEntree: el.querySelector('th:first-child:empty') !== null,
      }));

      expect(avant.tabIndex, `${path} : la région défilable n'est pas focalisable`).toBe(0);
      expect(avant.role, `${path} : la région n'est pas annoncée`).toBe('region');
      expect(avant.nom?.trim().length ?? 0, `${path} : région sans nom accessible`).toBeGreaterThan(0);
      // Mesuré le 27.12 : la guitare imposait à tous la largeur d'un tableau de phrases, et la
      // dernière colonne d'un tableau à double entrée, un mot par case, sortait de l'écran.
      if (avant.doubleEntree) expect(avant.defile, `${path} : ce petit tableau ne tient pas dans l'écran`).toBe(false);
      if (!avant.defile) continue; // le tableau tient : rien à atteindre
      scrolled.push(path);

      // Le focus doit atterrir sur la région elle-même, puis les flèches la
      // faire défiler. `ArrowRight`, pas `End` : `End` défile verticalement.
      await region.focus();
      expect(
        await region.evaluate((el) => el === document.activeElement),
        `${path} : le focus n'atterrit pas sur la région`,
      ).toBe(true);

      await page.keyboard.press('ArrowRight');
      await expect
        .poll(() => region.evaluate((el) => el.scrollLeft), {
          message: `${path} : les touches fléchées ne font pas défiler la région`,
          timeout: 2000,
        })
        .toBeGreaterThan(avant.scrollLeft);
    }
    expect(scrolled, 'aucun tableau ne défile : ce test ne mesure plus rien').not.toEqual([]);
  });

  for (const { path, world } of homes) {
    test(`${path} — chaque geste révèle un texte lisible, sans déborder`, async ({ page }) => {
      // Mesuré le 25.12 : sur Chrome et à cette largeur, la réponse derrière la
      // porte s'écrivait en taille 0, son unité `cqh` valant zéro quand la hauteur
      // de sa zone ne vient que d'un `min-height`. Rien ne débordait, le lien
      // marchait, et la phrase n'existait pas.
      for (const state of homeStates[world]) {
        await gotoStyled(page, path);
        await putHomeIn(page, state);
        const { width, tiny } = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          tiny: [...document.querySelectorAll<HTMLElement>('body *')]
            .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue?.trim()))
            .filter((el) => el.checkVisibility({ visibilityProperty: true }))
            .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 10)
            .map((el) => `${getComputedStyle(el).fontSize} « ${el.textContent?.trim().slice(0, 40)} »`),
        }));
        expect(tiny, `« ${state.name} » : texte illisible`).toEqual([]);
        expect(width, `« ${state.name} » : la page déborde`).toBe(EXPECTED_WIDTH);
      }
    });
  }
});
