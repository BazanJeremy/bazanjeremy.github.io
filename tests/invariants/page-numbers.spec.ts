/**
 * GATE — bloquant.
 *
 * Risque : probabilité basse × impact moyen.
 *
 * Avec trois pages, le site montre tous les numéros : le cas où il faut en
 * cacher n'y est pas encore visible, et ce test est seul à le vérifier.
 */
import { test, expect } from '@playwright/test';
import { pageNumbers } from '../../src/page-numbers.ts';

const row = (page: number, count: number) =>
  pageNumbers(page, count).map((n) => n ?? '…').join(' ');

test('numéros de page : les deux premiers, les deux derniers et la page en cours', () => {
  expect(row(1, 3)).toBe('1 2 3');
  expect(row(1, 20)).toBe('1 2 … 19 20');
  expect(row(10, 20)).toBe('1 2 … 10 … 19 20');
  expect(row(20, 20)).toBe('1 2 … 19 20');
  // Un seul numéro caché : l'écrire ne prend pas plus de place que les points.
  expect(row(4, 20)).toBe('1 2 3 4 … 19 20');
  expect(row(17, 20)).toBe('1 2 … 17 18 19 20');
});

test('jamais plus de sept éléments, et toujours la page en cours', () => {
  for (let count = 1; count <= 100; count++) {
    for (let page = 1; page <= count; page++) {
      const shown = pageNumbers(page, count);
      expect(shown.length, `page ${page} sur ${count}`).toBeLessThanOrEqual(7);
      expect(shown, `page ${page} sur ${count}`).toContain(page);
    }
  }
});
