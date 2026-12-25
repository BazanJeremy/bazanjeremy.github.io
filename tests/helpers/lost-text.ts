/**
 * Les textes qu'un bord coupe, ou qu'un autre texte recouvre.
 *
 * Les univers de l'accueil posent du texte dans des zones de taille fixe. Une
 * description plus longue, une traduction, ou un visiteur qui espace le texte suffit à
 * le faire sortir de sa zone : rien ne déborde de la page, et une ligne n'existe plus.
 */

/** Les espacements que le critère WCAG 1.4.12 demande de supporter. */
export const SPACED_TEXT = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-bottom: 2em !important; }`;

/** À passer à `page.evaluate`. */
export function readLostTexts(): string[] {
  const lost: string[] = [];
  const name = (text: string) => `« ${text.trim().replace(/\s+/g, ' ').slice(0, 50)} »`;
  const shown: { el: HTMLElement; text: string; size: number; lines: DOMRect[] }[] = [];

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    const text = node.textContent ?? '';
    if (!el || !text.trim() || el.closest('[aria-hidden="true"], .visually-hidden, .skip-link')) continue;
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    // Un menu collé en haut passe par-dessus tout, et une zone qui défile montre ses
    // lignes l'une après l'autre : ni l'un ni l'autre ne perd de texte.
    let zone: DOMRect | undefined;
    let stuck = false;
    for (let at: HTMLElement | null = el; at; at = at.parentElement) {
      const { position, overflowX, overflowY } = getComputedStyle(at);
      stuck ||= /sticky|fixed/.test(position);
      if (/auto|scroll/.test(overflowX + overflowY) && at !== document.body) zone ??= at.getBoundingClientRect();
    }
    if (stuck) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter(
      (r) => r.width > 1 && r.height > 1 && (!zone || (r.top >= zone.top - 2 && r.bottom <= zone.bottom + 2)),
    );
    if (lines.length) shown.push({ el, text, size: parseFloat(getComputedStyle(el).fontSize), lines });
  }

  for (const { el, text, size, lines } of shown) {
    // Le rectangle d'une ligne dépasse ses lettres, en haut comme en bas.
    const slack = 0.3 * size + 2;
    for (let at: HTMLElement | null = el; at && at !== document.body; at = at.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(at);
      if (/auto|scroll/.test(overflowX + overflowY)) break; // on l'atteint en défilant
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const box = at.getBoundingClientRect();
      const out = Math.max(
        ...lines.map((r) =>
          Math.max(box.top - r.top - slack, r.bottom - box.bottom - slack, box.left - r.left, r.right - box.right),
        ),
      );
      if (out > 2) lost.push(`coupé de ${Math.round(out)}px par <${at.tagName.toLowerCase()} class="${at.className}"> : ${name(text)}`);
    }
  }

  // Deux textes de même plan ne partagent pas leur place. Celui qu'un fond opaque
  // recouvre n'est plus à lire : c'est l'effet d'un geste, pas une collision.
  const onTop = (el: HTMLElement, r: DOMRect) => {
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    if (y < 0 || y > innerHeight) scrollBy({ top: y - innerHeight / 2, behavior: 'instant' });
    const now = y < 0 || y > innerHeight ? innerHeight / 2 : y;
    const top = document.elementFromPoint(x, now);
    return !top || top.contains(el) || el.contains(top);
  };
  for (const [i, a] of shown.entries()) {
    for (const b of shown.slice(i + 1)) {
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const hit = a.lines.some((p) =>
        b.lines.some(
          (q) =>
            Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 &&
            Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.4 * Math.min(a.size, b.size),
        ),
      );
      if (!hit) continue;
      if (onTop(a.el, a.lines[0]) === onTop(b.el, b.lines[0])) lost.push(`${name(a.text)} et ${name(b.text)} se recouvrent`);
    }
  }
  return lost;
}
