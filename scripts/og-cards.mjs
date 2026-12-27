/**
 * Ce que montre chaque image de partage, et son empreinte : celle de son texte, de son dessin et de la
 * mise en page.
 *
 * Le texte est incrusté dans les pixels, où rien ne peut le relire. `og-image.mjs` écrit donc cette
 * empreinte dans le PNG, et `invariants/og-copy` la recalcule : une image dont le titre, le dessin ou
 * la mise en page a changé depuis bloque la PR.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// CRLF : l'empreinte doit être la même sous Windows et en CI.
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const layout = read('scripts/og-image.html');

const homes = [
  {
    file: 'og-image.png',
    lang: 'fr',
    job: ['QA Engineer confirmé\u00a0·', "Testing augmenté par l'IA"],
    place: ['Suisse romande', 'CDI'],
  },
  {
    file: 'og-image-en.png',
    lang: 'en',
    job: ['Senior QA Engineer\u00a0·', 'AI-augmented testing'],
    place: ['French-speaking Switzerland', 'Permanent role'],
  },
];

/** Comme `typeset` dans `src/worlds/content.ts` : aucune ligne ne commence par une ponctuation. */
const typeset = (text) => text.replace(/ (?=[»:;?!%])/g, '\u00a0').replace(/« /g, '«\u00a0');

/** Le titre vient de l'article, et le dessin du site construit, aux couleurs des Rayons X. */
const articles = ['fr', 'en'].flatMap((lang) =>
  readdirSync(new URL(`../src/content/blog/${lang}`, import.meta.url)).flatMap((name) => {
    const source = read(`src/content/blog/${lang}/${name}`);
    const drawing = source.match(/^!\[.*\]\(\.\.\/images\/(.+\.svg)\)/m)?.[1];
    if (!drawing || /^draft: true/m.test(source)) return [];
    const title = source.match(/^title: (.*?)$/m)[1];
    return {
      file: `og/${name.replace(/\.md$/, '.png')}`,
      lang,
      title: typeset(title.startsWith('"') ? JSON.parse(title) : title),
      drawing: read(`dist/rayons-x/${drawing}`),
    };
  })
);

export const cards = [...homes, ...articles].map((card) => ({
  ...card,
  fingerprint: createHash('sha256').update(JSON.stringify([layout, card])).digest('hex'),
}));
