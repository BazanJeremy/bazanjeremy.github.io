/**
 * GATE — bloquant. Sans navigateur.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Sur l'accueil, l'article que l'on pointe s'affiche en grand, et son univers le
 * sait par `:has()`. Écrit `:has(a:is(:hover, :focus-visible))`, WebKit (27.2, celui
 * de Playwright) ne le relit pas quand le pointeur arrive droit d'une autre section,
 * ni au premier mouvement après l'ouverture : la place restait vide. Écrit
 * `:has(a:hover, a:focus-visible)`, il le relit. Mesuré le 26.12 dans les cinq
 * univers, au premier mouvement : 80 pannes sur 92, puis 0 sur 92.
 *
 * `home-content` regarde l'article pointé, mais seul WebKit montre le défaut, et la
 * CI d'une PR ne lance que Chromium. Ici, la règle se lit dans les octets servis :
 * un minifieur qui regrouperait les deux états serait vu aussi.
 */
import { test, expect } from '@playwright/test';
import { listFiles, readDistText, requireDist } from '../fixtures/dist.ts';

/** Chaque `name(…)` d'un texte, jusqu'à la parenthèse qui le ferme. */
const calls = (text: string, name: string): string[] =>
  text.split(`${name}(`).slice(1).map((rest) => {
    let depth = 1;
    let end = 0;
    while (depth && end < rest.length) depth += { '(': 1, ')': -1 }[rest[end++]] ?? 0;
    return `${name}(${rest.slice(0, end)}`;
  });

test.describe('Invariant — un `:has()` que WebKit relit', () => {
  test.beforeAll(() => requireDist());

  test('aucun `:has()` ne range un survol ou un focus dans un `:is()`', () => {
    const read = listFiles()
      .filter((file) => file.endsWith('.css'))
      .flatMap((file) => calls(readDistText(file), ':has').map((has) => ({ file, has })));
    expect(read.length, 'presque aucun `:has()` lu : le test ne prouve plus rien').toBeGreaterThan(50);

    const unread = read
      .filter(({ has }) => calls(has, ':is').some((is) => /:(hover|focus|active)/.test(is)))
      .map(({ file, has }) => `${file} : ${has}`);
    expect(unread, unread.join('\n')).toEqual([]);
  });
});
