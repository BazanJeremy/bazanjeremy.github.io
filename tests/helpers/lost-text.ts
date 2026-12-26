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

/**
 * À passer à `page.evaluate`. `covered` nomme les textes qu'un fond opaque recouvre : un
 * geste peut le vouloir, un visiteur qui espace le texte, jamais. À comparer avant et après.
 */
export function readLostTexts(): { lost: string[]; covered: string[] } {
  const lost: string[] = [];
  const name = (text: string) => `« ${text.trim().replace(/\s+/g, ' ').slice(0, 50)} »`;
  const shown: { el: HTMLElement; text: string; size: number; lines: DOMRect[] }[] = [];

  // Une ligne a la hauteur prévue par sa police, pas celle de ses lettres : dans un
  // titre très étroit, l'écart dépasse un tiers. On la ramène à ce qui est dessiné.
  const pen = document.createElement('canvas').getContext('2d');
  const drawn = (el: HTMLElement, text: string, lines: DOMRect[]) => {
    if (!pen) return lines;
    const { fontStyle, fontWeight, fontSize, fontFamily, textTransform } = getComputedStyle(el);
    pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
    const m = pen.measureText(textTransform === 'uppercase' ? text.toUpperCase() : text);
    return lines.map((r) => {
      const k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      const top = r.top + (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) * k;
      return new DOMRect(r.left, top, r.width, (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k);
    });
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    const text = node.textContent ?? '';
    // Un texte masqué aux lecteurs d'écran se lit quand même à l'œil. Seule exception : la
    // toile du Japon, dont les lettres se plient avec le tissu.
    if (!el || !text.trim() || el.closest('.skip-link, .curtain')) continue;
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    // Un menu collé en haut passe par-dessus tout, et une zone qui défile montre ses
    // lignes l'une après l'autre : ni l'un ni l'autre ne perd de texte. Un texte rogné en
    // entier est réservé aux lecteurs d'écran, avec ou sans la classe qui le dit.
    let zone: DOMRect | undefined;
    let stuck = false;
    let unseen = false;
    for (let at: HTMLElement | null = el; at; at = at.parentElement) {
      const { position, overflowX, overflowY, clipPath } = getComputedStyle(at);
      stuck ||= /sticky|fixed/.test(position);
      unseen ||= clipPath === 'inset(50%)';
      if (/auto|scroll/.test(overflowX + overflowY) && at !== document.body) zone ??= at.getBoundingClientRect();
    }
    if (stuck || unseen) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter(
      (r) => r.width > 1 && r.height > 1 && (!zone || (r.top >= zone.top - 2 && r.bottom <= zone.bottom + 2)),
    );
    if (!lines.length) continue;
    shown.push({ el, text, size: parseFloat(getComputedStyle(el).fontSize), lines: drawn(el, text, lines) });
  }

  for (const { el, text, lines } of shown) {
    for (let at: HTMLElement | null = el; at && at !== document.body; at = at.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(at);
      if (/auto|scroll/.test(overflowX + overflowY)) break; // on l'atteint en défilant
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const box = at.getBoundingClientRect();
      const out = Math.max(
        ...lines.map((r) =>
          Math.max(box.top - r.top, r.bottom - box.bottom, box.left - r.left, r.right - box.right),
        ),
      );
      if (out > 2) lost.push(`coupé de ${Math.round(out)}px par <${at.tagName.toLowerCase()} class="${at.className}"> : ${name(text)}`);
    }
  }

  // Deux textes de même plan ne partagent pas leur place. Celui qu'un fond opaque
  // recouvre n'est plus à lire : c'est l'effet d'un geste, pas une collision.
  const from = scrollY;
  const onTop = (el: HTMLElement, r: DOMRect) => {
    // Les lignes ont été lues avant tout défilement : on repart de leur place dans la page.
    const y = from + r.top + r.height / 2;
    scrollTo({ top: y - innerHeight / 2, behavior: 'instant' });
    // Un tampon pas encore posé est déjà là, à opacité 0 : il ne recouvre rien.
    const top = document
      .elementsFromPoint(r.left + r.width / 2, y - scrollY)
      .find((at) => at.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    return !top || top.contains(el) || el.contains(top);
  };
  for (const [i, a] of shown.entries()) {
    for (const b of shown.slice(i + 1)) {
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const hit = a.lines.some((p) =>
        b.lines.some(
          (q) =>
            Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 &&
            Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.2 * Math.min(a.size, b.size),
        ),
      );
      if (!hit) continue;
      if (onTop(a.el, a.lines[0]) === onTop(b.el, b.lines[0])) lost.push(`${name(a.text)} et ${name(b.text)} se recouvrent`);
    }
  }
  const covered = shown.filter(({ el, lines }) => !onTop(el, lines[0])).map(({ text }) => name(text));
  scrollTo({ top: from, behavior: 'instant' });
  return { lost, covered };
}
