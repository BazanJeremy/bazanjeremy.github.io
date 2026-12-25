/**
 * The movements, instant after instant. They are heavy, and the two languages share them:
 * each movement is a file of its own, and a page only points at what is in it.
 */
import { jointsOf, shade, strandsOf, toPath, type Point, type Weave } from './body';
import { armLength, contactAt, hold, pullUp, strikeAt, strikes, type Strike } from './moves';

const spread = <T>(count: number, make: (k: number, i: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i / (count - 1), i));

export const night = '#0b1620';
const glacier = '#27485a';
const coral = '#ff7b5f';
export const sun = '#ffd36b';

/* ---------- Front lever ---------- */

const lever = { size: 1800, bar: [1200, 0] as Point, instants: 62 };
const bodyOfLever: Weave = { trunk: 0, leg: 11, arm: 9, head: 9 };
const lifted = (angle: number, weave: Weave) =>
  toPath(strandsOf(hold(angle), weave, 'profile'), lever.size, lever.bar);

/** How the body goes up, in 1.9 second: the same sum as `--up`, in the stylesheet. */
const risen = (t: number) => t * (0.87 + t * (1.26 - 1.13 * t));
/** An instant lights up when the body is there. */
function timeOf(progress: number): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (risen(middle) < progress) low = middle;
    else high = middle;
  }
  return high * 1.9;
}

/** What the trail goes through, from the night to the sun. */
export const dusk = (k: number) => shade(k, glacier, '#6d6f70', coral, '#ffa565', sun);
export const leverInstants = spread(lever.instants, (k) => ({ colour: dusk(k), time: timeOf(k) }));

/** The body itself, hanging: the arms turn around the bar, the rest around the shoulders. */
const hanging = strandsOf(hold(0), bodyOfLever, 'profile');
const { leg: trunkStrands, arm: armStrands } = bodyOfLever;
export const athlete = {
  shoulders: Math.round(armLength * lever.size),
  arms: toPath(hanging.slice(trunkStrands, trunkStrands + armStrands), lever.size),
  body: toPath([...hanging.slice(0, trunkStrands), ...hanging.slice(trunkStrands + armStrands)], lever.size, [
    0,
    -armLength * lever.size,
  ]),
};

function drawLever() {
  const tracked = (angle: number) => {
    const { crown, shoulders, lead } = jointsOf(hold(angle));
    return [...lead.leg, shoulders, crown];
  };
  const tracks = (count: number) => {
    const moments = spread(count, (k) => tracked(90 * k));
    return moments[0].map((_, joint) => moments.map((points) => points[joint]));
  };
  const marks = tracks(16)
    .flat()
    .map(([x, y]) => `M${Math.round(x * lever.size + lever.bar[0])} ${Math.round(y * lever.size)}h0`)
    .join('');
  return {
    ...Object.fromEntries(spread(lever.instants, (k, i) => [`i${i}`, lifted(90 * k, { trunk: 0, leg: 5, arm: 3, head: 3 })])),
    end: lifted(90, bodyOfLever),
    arcs: toPath(tracks(19), lever.size, lever.bar),
    marks,
  };
}

/* ---------- Eight strikes ---------- */

/** Every strike lands at the same place: just before the name of the tool. */
const ring = { size: 1360, ground: 1500, target: 1270, instants: 20 };
export const strikeInstants = spread(ring.instants, (k) => shade(k, '#ffb85a', sun, '#fff6d8'));

function drawStrike(strike: Strike) {
  const origin: Point = [ring.target - contactAt(strike, 1)[0] * ring.size, ring.ground];
  const body = (t: number, weave: Weave) => toPath(strandsOf(strikeAt(strike, t), weave), ring.size, origin);
  const instant = (k: number, i: number) => [
    `i${i}`,
    body(k, i ? { trunk: 3, leg: 3, arm: 3, head: 2 } : { trunk: 7, leg: 5, arm: 4, head: 4 }),
  ];
  return {
    ...Object.fromEntries(spread(ring.instants, instant)),
    end: body(1, { trunk: 15, leg: 10, arm: 8, head: 8 }),
    arcs: toPath([spread(31, (k) => contactAt(strike, k))], ring.size, origin),
  };
}

/* ---------- Pull-up ---------- */

const bar = { size: 800, place: [2060, 520] as Point, instants: 58, crouched: 0.13 };
const since = (k: number) => bar.crouched + (1 - bar.crouched) * k;
export const pullUpInstants = spread(bar.instants, (k) => shade(since(k), '#c98a2a', '#e8593c', glacier, night));

function drawPullUp() {
  const body = (t: number, weave: Weave) => toPath(strandsOf(pullUp(t), weave, 'profile'), bar.size, bar.place);
  const dense: Weave = { trunk: 0, leg: 11, arm: 8, head: 8 };
  const loop = (joint: 'crown' | 'hips') => spread(46, (k) => jointsOf(pullUp(since(k)))[joint]);
  return {
    ...Object.fromEntries(
      spread(bar.instants, (k, i) => [`i${i}`, body(since(k), { trunk: 0, leg: 4, arm: 2, head: 2 })])
    ),
    standing: body(0, dense),
    crouched: body(bar.crouched, dense),
    end: body(1, dense),
    arcs: toPath([loop('crown'), loop('hips')], bar.size, bar.place),
  };
}

const drawings: Readonly<Record<string, () => Readonly<Record<string, string>>>> = {
  'front-lever': drawLever,
  ...Object.fromEntries(strikes.map((strike) => [strike.name, () => drawStrike(strike)])),
  'pull-up': drawPullUp,
};
export const moveNames = Object.keys(drawings);

export const drawMove = (name: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(drawings[name]())
    .map(([id, d]) => `<path id="${id}" d="${d}"/>`)
    .join('')}</svg>`;
