/**
 * GATE — bloquant.
 *
 * Risque : probabilité moyenne × impact moyen.
 *
 * Les listes d'articles sont découpées en pages au build. Quand le découpage est
 * faux, rien ne casse : un article n'est plus sur aucune page, ou une catégorie
 * montre ceux d'une autre.
 */
import { test, expect } from '@playwright/test';
import { dict, spoken } from '../fixtures/i18n.ts';
import { articles, articlesByLang, openedPages, PER_PAGE } from '../fixtures/pages.ts';
import { waitForStyle } from '../fixtures/styled-page.ts';

/** Une catégorie et son nombre d'articles, comme les Rayons X les écrivent. */
const choice = (name: string, count: number) => `${count} ${name}`;

test.describe("Listes d'articles", () => {
  for (const first of openedPages.filter((p) => p.list?.number === 1)) {
    const { tag } = first.list!;
    const { tag_choice, tag_all, pages: pagesName, newer, older } = dict[first.lang].blog;
    const all = articlesByLang(first.lang);
    const expected = all.filter((a) => tag === undefined || a.tag === tag);
    const pageCount = Math.ceil(expected.length / PER_PAGE);

    test(`${first.path} — de page en page, chaque article une fois`, async ({ page }) => {
      await page.goto(first.path, { waitUntil: 'domcontentloaded' });
      const nav = page.getByRole('navigation', { name: pagesName, exact: true });
      const seen: string[] = [];

      for (let n = 1; n <= pageCount; n++) {
        const suffix = n === 1 ? '' : `page/${n}/`;
        await expect(page).toHaveURL(first.path + suffix);
        await waitForStyle(page); // un clic suit, voir `styled-page.ts`

        const chosen = page
          .getByRole('navigation', { name: tag_choice, exact: true })
          .locator('[aria-current]');
        await expect(chosen, 'la catégorie affichée est signalée').toHaveText(choice(tag ?? tag_all, expected.length));

        seen.push(
          ...(await page
            .locator('main li a')
            .evaluateAll((cards) => cards.map((card) => card.getAttribute('href') ?? ''))),
        );

        if (pageCount === 1) {
          await expect(nav, 'une seule page : rien à parcourir').toHaveCount(0);
          break;
        }
        await expect(nav.locator('[aria-current="page"]')).toHaveText(`${n}`);
        const [previous, next] = [newer, older].map((name) => nav.getByRole('link', { name: spoken(name), exact: true }));
        await expect(previous).toHaveCount(n === 1 ? 0 : 1);
        await expect(next).toHaveCount(n === pageCount ? 0 : 1);
        if (n < pageCount) await next.click();
      }

      expect([...seen].sort(), 'articles montrés').toEqual(expected.map((a) => a.path).sort());
      const dates = seen.map((path) => all.find((a) => a.path === path)?.date ?? '');
      expect(dates, 'du plus récent au plus ancien').toEqual([...dates].sort().reverse());
    });

    test(`${first.path} — les catégories mènent à leur liste`, async ({ page }) => {
      await page.goto(first.path, { waitUntil: 'domcontentloaded' });
      const links = await page
        .getByRole('navigation', { name: tag_choice, exact: true })
        .getByRole('link')
        .evaluateAll((els) =>
          els.map((el) => `${el.textContent?.trim().replace(/\s+/g, ' ')} → ${el.getAttribute('href')}`),
        );
      const lists = openedPages.filter((p) => p.lang === first.lang && p.list?.number === 1);
      const wanted = lists.map(({ path, list }) => {
        const count = all.filter((a) => list?.tag === undefined || a.tag === list.tag).length;
        return `${choice(list?.tag ?? tag_all, count)} → ${path}`;
      });
      expect(links.sort()).toEqual(wanted.sort());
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
