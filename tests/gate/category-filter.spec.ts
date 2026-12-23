/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Le filtre des articles n'est que du CSS, une règle par catégorie écrite au
 * build. Quand une règle est fausse, rien ne casse : des articles manquent à la
 * liste, ou ceux d'une autre catégorie y restent.
 */
import { test, expect, type Page } from '@playwright/test';
import { dict } from '../fixtures/i18n.ts';
import { articles, articlesByLang, pages } from '../fixtures/pages.ts';
import { gotoStyled } from '../fixtures/styled-page.ts';

const shownPaths = (page: Page) =>
  page
    .locator('main li:visible a')
    .evaluateAll((cards) => cards.map((card) => `${card.getAttribute('href')}/`).sort());

test.describe('Filtre par catégorie', () => {
  for (const p of pages.filter((page) => page.kind === 'blog-index')) {
    const posts = articlesByLang(p.lang);
    const { tag_choice, tag_all } = dict[p.lang].blog;
    const tags = [...new Set(posts.map((a) => a.tag))];
    const pathsOf = (tag: string) =>
      posts.filter((a) => tag === tag_all || a.tag === tag).map((a) => a.path).sort();
    const choices = (page: Page) => page.getByRole('group', { name: tag_choice });
    /** Le bouton d'une catégorie, avec le nombre d'articles qu'il annonce. */
    const button = (page: Page, tag: string) =>
      choices(page).getByRole('radio', { name: `${tag} ${pathsOf(tag).length}`, exact: true });

    test(`${p.path} — chaque catégorie ne montre que ses articles`, async ({ page }) => {
      await gotoStyled(page, p.path);
      await expect(button(page, tag_all), 'tous les articles sont montrés au départ').toBeChecked();

      // Tout revoir en dernier : c'est aussi le chemin du retour.
      for (const tag of [...tags, tag_all]) {
        // Clic sur le texte, comme un visiteur : il est posé par-dessus le bouton radio.
        await choices(page).getByText(tag, { exact: true }).click();
        await expect(button(page, tag)).toBeChecked();
        expect(await shownPaths(page), `articles montrés pour « ${tag} »`).toEqual(pathsOf(tag));
      }
    });

    test(`${p.path} — le filtre se règle au clavier`, async ({ page }) => {
      await gotoStyled(page, p.path);
      await button(page, tag_all).focus();
      await page.keyboard.press('ArrowRight');

      const checked = page.getByRole('radio', { checked: true });
      await expect(checked, 'la flèche passe à la catégorie suivante').not.toHaveValue('');
      await expect(checked, 'et le focus la suit').toBeFocused();
      expect((await shownPaths(page)).length).toBeLessThan(posts.length);
    });
  }

  test('une catégorie porte un seul nom dans chaque langue', () => {
    // `tag` est un texte libre : une faute de frappe crée une catégorie à part.
    const translated = new Map<string, string>();
    const bad: string[] = [];
    for (const a of articles) {
      const other = articles.find((b) => b.lang !== a.lang && b.slug === a.translationSlug)?.tag;
      if (!other) continue;
      const known = translated.get(`${a.lang} ${a.tag}`) ?? other;
      if (other !== known) bad.push(`${a.file} : « ${a.tag} » répond à « ${known} » et à « ${other} »`);
      translated.set(`${a.lang} ${a.tag}`, known);
    }
    expect(bad, bad.length ? `Catégories à deux noms :\n  ${bad.join('\n  ')}` : '').toEqual([]);
  });
});
