/**
 * The ridge: a summit for each article. A summit is a stack of slices, from the back to the
 * front, and each slice hides the foot of the one behind it. The stylesheet colours them.
 */
const slices = 25;
const steps = 30;
/** The peak is a third of the way from the back to the front. */
const peak = 0.3;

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
const edges = (x: number, y: number) => {
  let [sum, share, u, v] = [0, 0.55, x, y];
  for (let i = 0; i < 4; i++) {
    sum += share * (1 - Math.abs(2 * noise(u, v) - 1));
    share *= 0.48;
    [u, v] = [u * 1.7 + v * 1.1 + 5.2, v * 1.7 - u * 1.1 + 1.3];
  }
  return sum;
};

/** The frame of a summit: 96 wide for 330 high, around its middle, two units for each. */
export const frame = { width: 96, height: 330, box: '-96 0 192 660' } as const;
const ground = 300;

/** The summits of `count` articles, and the order in which they hide one another. */
export function ridge(count: number) {
  const summits = Array.from({ length: count }, (_, i) => ({
    height: 108 + 84 * chance(i + 2) + 22 * Math.sin((i / Math.max(1, count - 1)) * Math.PI),
    shift: (chance(i + 90) - 0.5) * 34,
    width: 118 + 26 * chance(i + 11),
  }));
  const highestFirst = summits.map((_, i) => i).sort((a, b) => summits[b].height - summits[a].height);

  return summits.map(({ height, shift, width }, i) => {
    const reliefAt = (x: number, z: number) => 0.62 + 0.5 * edges(x * 1.9 + i * 7.3, z * 2.6 + i * 3.1);
    const paths: string[] = [];
    for (let k = 0; k < slices; k++) {
      const z = k / (slices - 1);
      const depth = (z - peak) / (z < peak ? 0.42 : 0.72);
      const points: [number, number][] = [];
      for (let j = 0; j <= steps; j++) {
        const x = (j / steps - 0.5) * 2;
        const slope = 1 - Math.hypot(x, depth);
        if (slope <= 0.015) continue;
        const up = (height * slope ** 1.12 * reliefAt(x, z)) / reliefAt(0, peak);
        points.push([Math.round((shift + x * width) * 2), Math.round((ground - 36 + z * 52 - up) * 2)]);
      }
      if (points.length < 3) continue;
      const strides = points.slice(1).map(([x, y], j) => {
        const [dx, dy] = [x - points[j][0], y - points[j][1]];
        return `${dx}${dy < 0 ? '' : ' '}${dy}`;
      });
      paths.push(`M${points[0].join(' ')}l${strides.join(' ').replace(/ -/g, '-')}z`);
    }
    return {
      paths,
      /** The highest one is behind all the others. */
      rank: highestFirst.indexOf(i),
      /** The top, for whoever runs along the ridge. */
      top: [(i + 0.5) * frame.width + shift, ground - 36 + peak * 52 - height - 8] as const,
      height,
    };
  });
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
