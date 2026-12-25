/**
 * The drawing of an article, as an old console would show it: a handful of
 * pixels, a handful of colours, and a 4 × 4 dither from one colour to the next.
 */
import sharp from 'sharp';
import { repaint, withoutHalo, type Palette } from '../drawings';

type Colour = readonly [red: number, green: number, blue: number];

const NIGHT = '#0d0a12';
const PLUM = '#221c2b';
const SLATE = '#3d3547';
const ASH = '#6b6076';
const STONE = '#b8a98f';
const BONE = '#eadfc8';
const EMBER = '#ff6a1f';
const BLOOD = '#a3181f';
const WINE = '#4a1420';

/** By the fire, and in the dark. */
const lit = {
  paint: {
    background: NIGHT, dark: PLUM, grey: SLATE, light: ASH, white: BONE,
    green: EMBER, deepGreen: BLOOD, ink: NIGHT, water: WINE,
  } satisfies Palette,
  colours: [NIGHT, PLUM, SLATE, ASH, STONE, BONE, EMBER, '#ffc64a', BLOOD, WINE, '#8c4a32'],
};
const dark = {
  paint: {
    background: NIGHT, dark: PLUM, grey: SLATE, light: ASH, white: STONE,
    green: STONE, deepGreen: ASH, ink: NIGHT, water: PLUM,
  } satisfies Palette,
  colours: [NIGHT, PLUM, SLATE, ASH, STONE],
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const read = (hex: string): Colour => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Colour;

async function draw(svg: string, width: number, height: number, { paint, colours }: typeof lit) {
  const palette = colours.map(read);
  const pixels = await sharp(Buffer.from(repaint(withoutHalo(svg), paint)))
    .resize(width, height, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer();
  for (let i = 0; i < width * height; i++) {
    const threshold = BAYER[(Math.floor(i / width) % 4) * 4 + ((i % width) % 4)];
    const shift = ((threshold + 0.5) / 16 - 0.5) * 30;
    const [red, green, blue] = pixels.subarray(i * 3, i * 3 + 3);
    // The eye tells greens apart better than reds and blues.
    const distance = ([r, g, b]: Colour) =>
      2 * (red + shift - r) ** 2 + 4 * (green + shift - g) ** 2 + 3 * (blue + shift - b) ** 2;
    pixels.set(palette.reduce((best, colour) => (distance(colour) < distance(best) ? colour : best)), i * 3);
  }
  return pixels;
}

const encode = (pixels: Buffer, width: number, height: number) =>
  sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ lossless: true, effort: 6 }).toBuffer();

/** On the open page of the grimoire. */
export const page = async (svg: string) => encode(await draw(svg, 216, 79, lit), 216, 79);

/** Around the page: the drawing in the dark, and the same one lit just below. */
export const card = async (svg: string) =>
  encode(Buffer.concat([await draw(svg, 80, 29, dark), await draw(svg, 80, 29, lit)]), 80, 58);
