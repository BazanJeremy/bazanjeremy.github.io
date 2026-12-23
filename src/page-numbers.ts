/**
 * Page numbers to show: the first two, the last two and the current one, `null`
 * standing for a gap. Seven items at most, so that the row fits on a phone.
 *
 * Page 10 of 20 → 1 2 … 10 … 19 20
 */
export function pageNumbers(page: number, pageCount: number): (number | null)[] {
  const kept = (n: number) => n <= 2 || n > pageCount - 2 || n === page;
  const all = Array.from({ length: pageCount }, (_, i) => i + 1);
  return all
    .map((n) => {
      if (kept(n)) return n;
      // A gap of a single page: its number takes no more room than the dots.
      return kept(n - 1) && kept(n + 1) ? n : null;
    })
    .filter((n, i, row) => n !== null || row[i - 1] !== null);
}
