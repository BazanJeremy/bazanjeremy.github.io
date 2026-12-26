/**
 * The marquetry around the eight sound holes. A real one is made of thin rings of
 * dyed wood, cut into tiles and shifted from one ring to the next: so is this one,
 * with circles and dashes. Each pattern says something about its tool.
 */
import { round } from './neck';

/** A ring of wood. The band goes from 0, along the hole, to 1. */
interface Ring {
  readonly from: number;
  readonly to: number;
  readonly colour: string;
  /** Lengths and gaps, one after the other, in tiles. Without them, a plain ring. */
  readonly dash?: readonly number[];
  readonly shift?: number;
}

interface Pattern {
  readonly wood: string;
  /** How many tiles make one turn: a multiple of `every`. */
  readonly tiles: number;
  readonly every: number;
  readonly rings: (tiles: number) => readonly Ring[];
}

const ebony = '#140705';
const maple = '#fff1d6';

/** `count` thin rings, one above the other, between the two borders of the band. */
const stack = (count: number, ring: (part: number, i: number) => Omit<Ring, 'from' | 'to'> | Omit<Ring, 'from' | 'to'>[]) => {
  const height = 0.66 / count;
  return Array.from({ length: count }, (_, i) =>
    [ring((i + 0.5) / count, i)].flat().map((one) => ({
      ...one,
      from: 0.17 + i * height,
      to: 0.17 + (i + 1) * height + 0.01,
    }))
  ).flat();
};

/** A tile of a given width, in the middle of its place. */
const centred = (width: number, every = 1, place = 0) => ({
  dash: [width, every - width],
  shift: place + 0.5 - width / 2,
});

const patterns: Readonly<Record<string, Pattern>> = {
  // A rope of two strands: the judge, and what checks it.
  EvalForge: {
    wood: '#f2dfb6',
    tiles: 36,
    every: 2,
    rings: () =>
      stack(8, (part) => [
        { colour: '#c22f0c', dash: [0.62, 1.38], shift: part * 1.1 },
        { colour: '#e8901c', dash: [0.62, 1.38], shift: part * 1.1 + 1 },
      ]),
  },
  // Lines of writing.
  testscribe: {
    wood: '#0f5a4a',
    tiles: 60,
    every: 10,
    rings: () =>
      [0, 3.7, 1.9, 6.1].map((shift, i) => ({
        from: 0.22 + i * 0.155,
        to: 0.31 + i * 0.155,
        colour: maple,
        dash: [1.7, 0.4, 0.8, 0.4, 2.5, 0.4, 0.6, 0.4, 2.2, 0.6],
        shift,
      })),
  },
  // A rampart: points all around.
  skyguard: {
    wood: '#1d3557',
    tiles: 26,
    every: 1,
    rings: () =>
      stack(9, (part) => [
        { colour: '#9ccbf0', dash: [0.2, 0.8], shift: 0.4 - part * 0.4 },
        { colour: '#9ccbf0', dash: [0.2, 0.8], shift: 0.4 + part * 0.4 },
      ]),
  },
  // A chequerboard, and the one tile that does not belong there.
  'anomaly-sentinel': {
    wood: '#f7c62c',
    tiles: 40,
    every: 1,
    rings: (tiles) => [
      ...stack(4, (_, i) => ({ colour: ebony, dash: [0.5, 0.5], shift: (i % 2) / 2 })),
      { from: 0.33, to: 0.51, colour: '#e0340c', dash: [0.5, tiles - 0.5], shift: Math.round(tiles * 0.86) },
    ],
  },
  // Wolf's teeth: three of them come and go.
  flakysense: {
    wood: maple,
    tiles: 30,
    every: 1,
    rings: (tiles) => [
      ...stack(9, (part) => ({ colour: '#a91f4b', ...centred(1 - part) })),
      ...[0.07, 0.42, 0.79].map((place) => ({
        from: 0.17,
        to: 0.83,
        colour: '#e9a9bc',
        dash: [1, tiles - 1],
        shift: Math.round(tiles * place),
      })),
    ],
  },
  // Three verdicts, one after the other.
  ReleaseGuard: {
    wood: '#1b1716',
    tiles: 24,
    every: 3,
    rings: () =>
      [0, 1.5].flatMap((row, i) =>
        ['#3ba873', '#f4be1e', '#d8380f'].map((colour, k) => ({
          from: 0.21 + i * 0.31,
          to: 0.48 + i * 0.31,
          colour,
          dash: [0.84, 2.16],
          shift: k + row,
        }))
      ),
  },
  // A load that rises and falls.
  loadlens: {
    wood: '#0e4a46',
    tiles: 60,
    every: 12,
    rings: () => {
      const load = [1, 2, 2, 3, 4, 6, 7, 5, 4, 3, 2, 1];
      return stack(7, (_, i) => {
        // The bars at least this tall, and the gap up to the next one.
        const bars = load.flatMap((height, at) => (height > i ? [at] : []));
        const dash = bars.flatMap((at, k) => [0.62, (bars[k + 1] ?? bars[0] + load.length) - at - 0.62]);
        return { colour: i > 4 ? maple : '#8fe3d5', dash, shift: bars[0] };
      });
    },
  },
  // Diamonds in three woods: three disciplines.
  'claude-qa-toolkit': {
    wood: '#3a1a4a',
    tiles: 27,
    every: 3,
    rings: () =>
      stack(8, (part) =>
        ['#ffd98a', '#f0740f', '#c79be0'].map((colour, k) => ({
          colour,
          ...centred(0.96 * (1 - Math.abs(2 * part - 1)), 3, k),
        }))
      ),
  },
};

/** The thin lines that frame every marquetry. */
const frame: readonly Ring[] = [
  { from: 0, to: 0.06, colour: ebony },
  { from: 0.06, to: 0.11, colour: maple },
  { from: 0.11, to: 0.16, colour: ebony },
  { from: 0.84, to: 0.89, colour: ebony },
  { from: 0.89, to: 0.94, colour: maple },
  { from: 0.94, to: 1, colour: ebony },
];

export interface Circle {
  readonly r: number;
  readonly width: number;
  readonly colour: string;
  readonly turn?: number;
  readonly dash?: string;
  readonly shift?: number;
}

/**
 * The circles of a rosette, between two radii. The thinner the band, the more
 * tiles in a turn: they keep their shape.
 */
export function rosette(tool: string, inner: number, outer: number): Circle[] {
  const pattern = patterns[tool];
  if (!pattern) throw new Error(`No rosette for the tool "${tool}": draw it in src/worlds/guitar/rosettes.ts`);
  const shape = (r1: number, r2: number) => (r1 + r2) / (r2 - r1);
  const turn = Math.round((pattern.tiles * shape(inner, outer)) / shape(60, 97) / pattern.every) * pattern.every;
  const rings: Ring[] = [{ from: 0, to: 1, colour: pattern.wood }, ...pattern.rings(turn), ...frame];
  return rings.map(({ from, to, colour, dash, shift = 0 }) => ({
    r: round(inner + ((from + to) / 2) * (outer - inner)),
    width: round((to - from) * (outer - inner)),
    colour,
    ...(dash && {
      turn,
      dash: dash.map((length) => Number(Math.max(0, length).toFixed(2))).join(' '),
      shift: Number((-shift).toFixed(2)),
    }),
  }));
}
