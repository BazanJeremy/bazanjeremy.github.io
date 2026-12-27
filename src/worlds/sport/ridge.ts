/**
 * The summits: one for each article. A summit is a stack of slices, from the back to the
 * front, and each slice hides the foot of the one behind it. The stylesheet colours them.
 */
type Point = [number, number];

/** The peak is a third of the way from the back to the front. */
const peakAt = 0.3;

/** A number between 0 and 1, always the same for the same place. */
const chance = (i: number) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const grain = (x: number, y: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const noise = (x: number, y: number) => {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const ease = (k: number) => k * k * (3 - 2 * k);
  const [a, b] = [ease(x - column), ease(y - row)];
  const [p, q, r, s] = [grain(column, row), grain(column + 1, row), grain(column, row + 1), grain(column + 1, row + 1)];
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
};
/** Noise folded on itself: what was a wave becomes an edge. */
const edges = (x: number, y: number, octaves: number) => {
  let [sum, share, u, v] = [0, 0.55, x, y];
  for (let i = 0; i < octaves; i++) {
    sum += share * (1 - Math.abs(2 * noise(u, v) - 1));
    share *= 0.48;
    [u, v] = [u * 1.7 + v * 1.1 + 5.2, v * 1.7 - u * 1.1 + 1.3];
  }
  return sum;
};

interface Cut {
  /** From the middle to the side, at the foot. */
  half: number;
  height: number;
  /** From the back to the front, seen from above. */
  depth: number;
  slices?: number;
  steps?: number;
  /** How fine the rock is. */
  octaves?: number;
}

/** The slices of one summit, around the middle of its foot. */
function mountain(i: number, { half, height, depth, slices = 25, steps = 30, octaves = 4 }: Cut) {
  const reliefAt = (x: number, z: number) => 0.62 + 0.5 * edges(x * 1.9 + i * 7.3, z * 2.6 + i * 3.1, octaves);
  return Array.from({ length: slices }, (_, k) => {
    const z = k / (slices - 1);
    const far = (z - peakAt) / (z < peakAt ? 0.42 : 0.72);
    const points: Point[] = [];
    for (let j = 0; j <= steps; j++) {
      const x = (j / steps - 0.5) * 2;
      const slope = 1 - Math.hypot(x, far);
      if (slope <= 0.015) continue;
      points.push([x * half, z * depth - (height * slope ** 1.12 * reliefAt(x, z)) / reliefAt(0, peakAt)]);
    }
    return points;
  }).filter((points) => points.length > 2);
}

/** A slice as a path, two units for each, once moved. */
function outline(points: Point[], [right, down]: Point) {
  const [start, ...rest] = points.map(([x, y]) => [Math.round((x + right) * 2), Math.round((y + down) * 2)]);
  let [x, y] = start;
  const strides = rest.map(([a, b]) => {
    const [dx, dy] = [a - x, b - y];
    [x, y] = [a, b];
    return `${dx}${dy < 0 ? '' : ' '}${dy}`;
  });
  return `M${start.join(' ')}l${strides.join(' ').replace(/ -/g, '-')}z`;
}

/** The size of the summit of an article, wherever it is drawn. */
const measure = (i: number, count: number) => ({
  height: 108 + 84 * chance(i + 2) + 22 * Math.sin((i / Math.max(1, count - 1)) * Math.PI),
  shift: (chance(i + 90) - 0.5) * 34,
  half: 118 + 26 * chance(i + 11),
});

/** The frame of a summit: 96 wide for 330 high, around its middle, two units for each. */
export const frame = { width: 96, height: 330, box: '-96 0 192 660' } as const;
const ground = 300;

/** The summits of the latest articles, `count` in all, and the order in which they hide one another. */
export function ridge(latest: number, count: number) {
  const summits = Array.from({ length: latest }, (_, i) => measure(i, count));
  const highestFirst = summits.map((_, i) => i).sort((a, b) => summits[b].height - summits[a].height);

  return summits.map(({ height, shift, half }, i) => ({
    paths: mountain(i, { half, height, depth: 52 }).map((slice) => outline(slice, [shift, ground - 36])),
    /** The highest one is behind all the others. */
    rank: highestFirst.indexOf(i),
    /** The top, for whoever runs along the ridge. */
    top: [(i + 0.5) * frame.width + shift, ground - 36 + peakAt * 52 - height - 8] as const,
    height,
  }));
}

/** The way from one top to the next: down to the pass, then up again. */
export function crest(summits: ReturnType<typeof ridge>): string {
  return summits
    .map(({ top, height }, i) => {
      const at = top.map((n) => Math.round(n)).join(' ');
      if (i === 0) return `M${at}`;
      const pass = Math.round(ground - Math.min(summits[i - 1].height, height) * 0.42);
      return `Q${i * frame.width} ${pass} ${at}`;
    })
    .join('');
}

/** The same summit in a list, wide enough to meet the next one. */
export const wide = { box: '-480 0 960 600' } as const;
export function peak(i: number, count: number) {
  const { height, shift, half } = measure(i, count);
  const slices = mountain(i, { half: half * 1.95, height: height * 1.28, depth: 62, steps: 36, octaves: 5 });
  return { height, paths: slices.map((slice) => outline(slice, [shift * 1.5, 264])) };
}

/** A colour between several others, each one at its place from 0 to 1. */
const between = (stops: [number, string][], at: number) => {
  const next = Math.max(1, stops.findIndex(([place]) => place >= at));
  const [[p, from], [q, to]] = [stops[next - 1], stops[next]];
  const part = (hex: string, n: number) => parseInt(hex.slice(1 + 2 * n, 3 + 2 * n), 16);
  const mixed = [0, 1, 2].map((n) => Math.round(part(from, n) + ((part(to, n) - part(from, n)) * (at - p)) / (q - p)));
  return `rgb(${mixed.join(' ')})`;
};
/** The sun is behind: from the peak to the night of the valley. */
const lit: [number, string][] = [[0, '#ffc073'], [0.18, '#ffa362'], [0.36, '#ff7b5f'], [0.52, '#e2614b'], [0.66, '#a54a40'], [0.79, '#5e3435'], [0.91, '#1f1e28'], [1, '#0b1620']];
const glint: [number, string][] = [[0, '#fffbe8'], [0.3, '#fff0c0'], [0.55, '#ffe08f'], [0.74, '#ffc265'], [0.88, '#a76c48'], [1, '#4a3230']];

/** The same summit, as tall as the page: its peak is at the top of the frame, where the trail starts. */
export const giant = { box: '-840 0 1680 1020' } as const;
export function climb(i: number) {
  const slices = mountain(i, { half: 420, height: 440, depth: 104, slices: 36, steps: 84, octaves: 5 });
  const [x, y] = slices.flat().reduce((high, point) => (point[1] < high[1] ? point : high));
  return slices.map((slice, k) => ({
    d: outline(slice, [-x, -y]),
    fill: between(lit, k / (slices.length - 1)),
    stroke: between(glint, k / (slices.length - 1)),
  }));
}
