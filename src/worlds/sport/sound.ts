/**
 * The sounds of the sport world, and the gesture each one goes with.
 *
 * Jérémy chose them by ear, among two for each gesture, on 26.12.2026: a change in here
 * that is not a new choice must give the same samples.
 */
import { play } from '../sound/player';
import {
  add,
  breath,
  chance,
  decay,
  drive,
  fadeOut,
  filter,
  noise,
  normalize,
  room,
  shape,
  silence,
  strike,
  tone,
  type Mode,
  type Samples,
} from '../sound/synth';

const { PI, exp, pow, sin } = Math;

/** The strike of each tool: how loud, then its pitch, weight, slap, brightness and length. */
const strikes: Readonly<Record<string, readonly [number, number, number, number, number, number]>> = {
  EvalForge: [0.4685, 1, 0.8, 1, 2600, 1],
  testscribe: [0.548, 0.9, 1, 0.95, 2300, 1.1],
  skyguard: [0.5201, 1.28, 0.6, 1.05, 3300, 0.75],
  'anomaly-sentinel': [0.6114, 0.74, 1.25, 0.5, 1500, 1.2],
  flakysense: [0.6076, 0.84, 1.05, 1.3, 2500, 1.15],
  ReleaseGuard: [0.5407, 1.2, 0.68, 1.1, 3000, 0.8],
  loadlens: [0.4952, 0.76, 1.2, 1.4, 2300, 1.3],
  'claude-qa-toolkit': [0.6006, 0.68, 1.35, 0.55, 1350, 1.3],
};

/** A strike on the heavy bag, and the chain that holds it. */
function blow(i: number, k: number, weight: number, slap: number, bright: number, long: number): Samples {
  const sound = silence(0.62);
  const leather: readonly Mode[] = [
    [238 * k, 1, 0.09 * long],
    [331 * k, 1, 0.08 * long],
    [472 * k, 0.95, 0.07 * long],
    [690 * k, 0.7, 0.055 * long],
  ];
  add(sound, shape(tone(0.3, (t) => k * (72 + 120 * exp(-t / 0.02))), decay(0.002, 0.19 * long)), 0, 0.62 * weight);
  add(sound, normalize(strike(0.2, leather, 2600)), 0, 0.6);
  add(sound, breath(0.11, 81 + i, 760 * k, 0.55, decay(0.002, 0.085 * long)), 0, 0.95);
  add(sound, breath(0.05, 91 + i, bright, 0.7, decay(0.0008, 0.034 * long)), 0.001, 0.62 * slap);
  drive(sound, 1.9);

  const next = chance(101 + i);
  for (let n = 0; n < 6; n++) {
    const p = 0.9 + 0.25 * next();
    const link: readonly Mode[] = [
      [2310 * p, 1, 0.1],
      [3160 * p, 0.8, 0.08],
      [4390 * p, 0.6, 0.07],
      [5480 * p, 0.35, 0.05],
    ];
    add(sound, strike(0.14, link, 2e4), 0.09 + 0.035 * n + 0.02 * next(), 0.03 * (0.4 + 0.6 * next()) * (1 - n / 8));
  }
  return fadeOut(room(sound, 0.3, 0.13, 1.2), 0.1);
}

/** Two hands, one after the other, on a steel bar. */
function grip(): Samples {
  const sound = silence(0.72);
  const steel: readonly Mode[] = [
    [104, 0.5, 0.18],
    [213, 0.8, 0.4],
    [587, 0.8, 0.3],
    [1151, 0.5, 0.2],
    [1902, 0.25, 0.12],
    [2841, 0.1, 0.07],
  ];
  for (const [at, volume, seed] of [[0, 0.85, 141], [0.075, 1, 142]]) {
    add(sound, breath(0.04, seed, 1900, 0.7, decay(0.0015, 0.03), 'low'), at, 0.6 * volume);
    add(sound, normalize(strike(0.5, steel, 2600)), at, 0.8 * volume);
  }
  return fadeOut(room(sound, 0.3, 0.12, 1.3), 0.15);
}

function pebbles(to: Samples, at: number, seconds: number, count: number, volume: number, seed: number): void {
  const next = chance(seed);
  for (let i = 0; i < count; i++) {
    const u = next();
    const f = 1100 * pow(4.6, next());
    const one = shape(filter(noise(0.012, seed * 100 + i), 'band', f, 2.2), decay(0.0004, 0.003 + 0.007 * next()));
    add(to, one, at + seconds * u, volume * (0.15 + next() ** 3) * sin(PI * (0.12 + 0.8 * u)));
  }
}

/** Two steps on a stony path: the heel, then the toes. */
function steps(): Samples {
  const sound = silence(0.62);
  const heel = normalize(strike(0.12, [[88, 1, 0.09], [142, 0.7, 0.07], [230, 0.6, 0.05]], 2e4));
  for (const [at, volume, seed] of [[0, 1, 151], [0.33, 0.82, 161]]) {
    pebbles(sound, at, 0.06, 46, volume, seed);
    pebbles(sound, at + 0.085, 0.095, 60, 0.9 * volume, seed + 1);
    add(sound, heel, at + 0.004, 0.16 * volume);
  }
  return fadeOut(sound, 0.05);
}

// The first one is the gesture that the page asks for: it is also the first one computed.
// Up there, the body leaves the ground at once. Down here, it jumps when the bar is let go.
play([
  { on: '#hold', sound: grip, volume: 0.5357, from: 'press' },
  { on: '#bar', sound: grip, volume: 0.5357 },
  ...Object.entries(strikes).map(([tool, [volume, ...how]], i) => ({
    on: `#tool-${tool}`,
    sound: () => blow(i, ...how),
    volume,
  })),
  { on: '.points input', sound: steps, volume: 1.7288 },
]);
