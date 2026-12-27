/**
 * Génère les images de partage (1200×630) : la carte de l'accueil, une par langue, et une image par
 * article illustré. À relancer quand un titre, un dessin ou la mise en page change.
 *
 *   npm run build && node scripts/og-image.mjs   → public/og-image.png, public/og-image-en.png
 *                                                  et public/og/<slug>.png
 *   node scripts/og-image.mjs --out X            → écrit ailleurs (mise au point)
 *
 * La mise en page est dans `og-image.html`, ouverte dans le Chromium de Playwright : mêmes polices,
 * mêmes dessins et mêmes images que le site. `sharp` réduit ensuite les couleurs ; il est présent
 * dans node_modules via Astro, et n'est pas une dépendance déclarée du projet. Le script se lance à
 * la main, ce n'est pas une étape du build.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { cards } from './og-cards.mjs';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'public';
mkdirSync(`${out}/og`, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL('og-image.html', import.meta.url).href);

for (const card of cards) {
  await page.evaluate((card) => window.show(card), card);
  const file = `${out}/${card.file}`;
  const { size } = await sharp(await page.screenshot())
    .flatten({ background: '#fff' }) // sans canal alpha
    .png({ palette: true, effort: 10 })
    .withExif({ IFD0: { ImageDescription: card.fingerprint } })
    .toFile(file);
  console.log(`écrit ${file} (${Math.round(size / 1024)} Ko)`);
}
await browser.close();
