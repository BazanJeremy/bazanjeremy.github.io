/**
 * The geometry of the guitar: where the frets go, how far a string bends, and
 * how the name is cut into six strings.
 */
export const round = (x: number) => Math.round(x * 10) / 10;

/** From the nut to the nth fret, as on a real neck: the twelfth is halfway. */
export const fret = (scale: number, n: number) => scale * (1 - 2 ** (-n / 12));

/** Half a wave: a string bent as far as it goes. The stylesheet flattens it. */
export function wave(length: number, height: number, from = 0): string {
  const x = (part: number) => round(from + (length - from) * part);
  const rise = round(height * 0.512);
  return `M${from} 0C${x(0.163)} ${rise} ${x(0.319)} ${height} ${x(0.5)} ${height}S${x(0.837)} ${rise} ${length} 0`;
}

/** The blur of a string that moves too fast for the eye: the wave, up and down. */
export function blur(length: number, height: number, from = 0): string {
  const x = (part: number) => round(from + (length - from) * part);
  const rise = round(height * 0.512);
  return `${wave(length, height, from)}C${x(0.837)} ${-rise} ${x(0.681)} ${-height} ${x(0.5)} ${-height}S${x(0.163)} ${-rise} ${from} 0Z`;
}

// The letters of Six Caps, measured for a size of 1000: their widths, and the
// height of a capital.
const widths: Readonly<Record<string, number>> = {
  J: 250,
  E: 188,
  R: 250,
  M: 313,
  Y: 219,
  B: 250,
  A: 219,
  Z: 172,
  N: 250,
  ' ': 116,
};
const capital = 844;

export interface Letter {
  /** Without its accent: a pick takes its place. */
  readonly char: string;
  readonly accent: boolean;
  readonly transform: string;
  /** Its middle, where the string bends it. */
  readonly middle: number;
}

/** Spreads a word over the whole neck, from one height to another. */
export function letters(word: string, width: number, margin: number, top: number, bottom: number): Letter[] {
  const plain = [...word].map((char) => char.normalize('NFD'));
  const total = plain.reduce((sum, [char]) => sum + widths[char], -62);
  const scaleX = (width - 2 * margin) / total;
  const scaleY = (bottom - top) / capital;
  let x = margin - 31 * scaleX;
  return plain.flatMap(([char, accent]) => {
    const from = x;
    x += widths[char] * scaleX;
    if (char === ' ') return [];
    return {
      char,
      accent: accent !== undefined,
      transform: `translate(${round(from)} ${round(bottom)}) scale(${scaleX.toFixed(4)} ${scaleY.toFixed(4)})`,
      middle: (from + x) / 2,
    };
  });
}
