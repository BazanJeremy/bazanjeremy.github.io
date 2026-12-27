/**
 * The tools that make a sound: noise, a pure note, something struck, a small room.
 *
 * Every sound of the site is computed on the visitor's machine: no audio file, no
 * licence, no request. Chance is seeded, so what was chosen by ear is what is heard.
 * The order of the operations is part of the sound: a `Float32Array` rounds each time.
 */
export const RATE = 48000;

/** One channel, around zero. */
export type Samples = Float32Array<ArrayBuffer>;
/** A volume or a speed that changes with time, in seconds. */
export type Curve = (seconds: number) => number;
/** One frequency of something that is struck, and how long it takes to die out. */
export type Mode = readonly [frequency: number, strength: number, seconds: number];

const { PI, abs, ceil, cos, exp, floor, max, min, pow, round, sin, tan, tanh } = Math;

export const silence = (seconds: number): Samples => new Float32Array(ceil(seconds * RATE));

/** Numbers from 0 to 1, always the same ones for a seed. */
export const chance = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** From 0 to 1 between two moments, without a jolt. */
export const smooth = (from: number, to: number, at: number): number => {
  const t = min(1, max(0, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Rises in `attack` seconds, then dies out in `length` seconds. */
export const decay =
  (attack: number, length: number): Curve =>
  (t) =>
    t < attack ? t / attack : pow(10, (-3 * (t - attack)) / length);

/** Rises then falls, at its loudest `at` seconds after the start. */
export const swell =
  (at: number, width: number): Curve =>
  (t) =>
    exp(-(((t - at) / width) ** 2));

/** A number that wanders between 0 and 1, towards a new one `speed` times a second: one step for each sample. */
export function wander(seed: number, speed: number): () => number {
  const next = chance(seed);
  let a = next();
  let b = next();
  let p = 0;
  return () => {
    p += speed / RATE;
    if (p >= 1) {
      p--;
      a = b;
      b = next();
    }
    return a + (b - a) * (p * p * (3 - 2 * p));
  };
}

/** Adds a sound to another one, `at` seconds after its start. */
export function add(to: Samples, sound: Samples, at = 0, volume = 1): Samples {
  const from = round(at * RATE);
  const length = min(sound.length, to.length - from);
  for (let i = 0; i < length; i++) to[from + i] += volume * sound[i];
  return to;
}

export function shape(sound: Samples, volume: Curve): Samples {
  for (let i = 0; i < sound.length; i++) sound[i] *= volume(i / RATE);
  return sound;
}

/** The same sound, its loudest point at 1. */
export function normalize(sound: Samples): Samples {
  let peak = 1e-9;
  for (let i = 0; i < sound.length; i++) peak = max(peak, abs(sound[i]));
  const volume = 1 / peak;
  for (let i = 0; i < sound.length; i++) sound[i] *= volume;
  return sound;
}

export function fadeOut(sound: Samples, seconds: number): Samples {
  const length = min(sound.length, round(seconds * RATE));
  for (let i = 0; i < length; i++) sound[sound.length - 1 - i] *= 0.5 - 0.5 * cos((PI * i) / length);
  return sound;
}

/** Pushed against a ceiling: fuller, and never above 1. */
export function drive(sound: Samples, much: number): Samples {
  normalize(sound);
  for (let i = 0; i < sound.length; i++) sound[i] = tanh(much * sound[i]) / tanh(much);
  return sound;
}

/** A value that stays the same, or the one of the moment. */
const at = (value: number | Curve, t: number) => (typeof value === 'function' ? value(t) : value);

/** A pure note, whose frequency may move. */
export function tone(seconds: number, frequency: number | Curve): Samples {
  const sound = silence(seconds);
  let phase = 0;
  for (let i = 0; i < sound.length; i++) {
    sound[i] = sin(phase);
    phase += (2 * PI * at(frequency, i / RATE)) / RATE;
  }
  return sound;
}

export function noise(seconds: number, seed: number): Samples {
  const sound = silence(seconds);
  const next = chance(seed);
  for (let i = 0; i < sound.length; i++) sound[i] = 2 * next() - 1;
  return sound;
}

type Part = 'low' | 'band' | 'high';

/** Keeps what is below a frequency, around it or above it. That frequency may move. */
export function filter(sound: Samples, keep: Part, frequency: number | Curve, q = 0.707): Samples {
  const k = 1 / q;
  let [g, d, a, b] = [0, 0, 0, 0];
  for (let i = 0; i < sound.length; i++) {
    if (!i || (typeof frequency === 'function' && !(i % 16))) {
      g = tan((PI * at(frequency, i / RATE)) / RATE);
      d = 1 / (1 + g * (g + k));
    }
    const high = (sound[i] - (g + k) * a - b) * d;
    const band = g * high + a;
    const low = g * band + b;
    a = g * high + band;
    b = g * band + low;
    sound[i] = keep === 'low' ? low : keep === 'high' ? high : band * k;
  }
  return sound;
}

/** A breath of noise, around one frequency unless told otherwise. */
export const breath = (
  seconds: number,
  seed: number,
  frequency: number | Curve,
  q: number,
  volume: Curve,
  keep: Part = 'band',
): Samples => normalize(shape(filter(noise(seconds, seed), keep, frequency, q), volume));

/** Something struck once. The harder the contact, in hertz, the brighter it is. */
export function strike(seconds: number, modes: readonly Mode[], hardness: number): Samples {
  const sound = silence(seconds);
  for (const [frequency, strength, ring] of modes) {
    const r = pow(10, -3 / (ring * RATE));
    const w = (2 * PI * frequency) / RATE;
    const c = 2 * r * cos(w);
    const q = r * r;
    const length = min(sound.length, ceil(ring * 1.3 * RATE));
    let now = (strength / (1 + (frequency / hardness) ** 2)) * r * sin(w);
    let before = 0;
    for (let i = 1; i < length; i++) {
      sound[i] += now;
      const next = c * now - q * before;
      before = now;
      now = next;
    }
  }
  return sound;
}

/** A small clear bell. */
export const chime = (frequency: number, ring: number): Samples =>
  normalize(
    strike(
      ring * 1.1,
      [
        [frequency, 1, ring],
        [2 * frequency, 0.3, ring * 0.6],
        [3 * frequency, 0.14, ring * 0.4],
        [4.17 * frequency, 0.08, ring * 0.2],
      ],
      4200,
    ),
  );

/** The click of a small mechanism: the larger `pitch`, the smaller it is. */
export const click = (pitch: number, seed: number): Samples => {
  const parts: readonly Mode[] = [
    [740 * pitch, 0.6, 0.04],
    [1480 * pitch, 1, 0.03],
    [2650 * pitch, 0.8, 0.022],
    [4200 * pitch, 0.4, 0.015],
  ];
  return add(normalize(strike(0.08, parts, 2e4)), breath(0.006, seed, 1500, 0.7, decay(0.0003, 0.005), 'high'), 0, 0.5);
};

/** Reads a sound again, faster or slower: its pitch goes up or down. */
export function replay(sound: Samples, speed: Curve): Samples {
  const out = new Float32Array(sound.length);
  let at = 0;
  for (let i = 0; i < out.length; i++) {
    const k = floor(at);
    if (k + 2 >= sound.length) break;
    const u = at - k;
    const a = sound[k - 1] || 0;
    const b = sound[k];
    const c = sound[k + 1];
    const d = sound[k + 2];
    out[i] = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    at += speed(i / RATE);
  }
  return out;
}

/** A small room around a sound: four echoes that feed one another. */
export function room(sound: Samples, seconds: number, volume: number, size: number): Samples {
  const echo = (ms: number) => {
    const line = new Float32Array(round((ms * size * RATE) / 1e3));
    return [line, pow(10, (-3 * line.length) / RATE / seconds) / 2] as const;
  };
  const [[line1, gain1], [line2, gain2], [line3, gain3], [line4, gain4]] = [echo(13.7), echo(17.9), echo(23.3), echo(29.1)];
  const out = sound.slice();
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  for (let i = 0; i < sound.length; i++) {
    const [at1, at2, at3, at4] = [i % line1.length, i % line2.length, i % line3.length, i % line4.length];
    a += 0.55 * (line1[at1] - a);
    b += 0.55 * (line2[at2] - b);
    c += 0.55 * (line3[at3] - c);
    d += 0.55 * (line4[at4] - d);
    const all = a + b + c + d;
    out[i] += volume * all;
    line1[at1] = sound[i] + gain1 * all;
    line2[at2] = sound[i] + gain2 * (a - b + c - d);
    line3[at3] = sound[i] + gain3 * (a + b - c - d);
    line4[at4] = sound[i] + gain4 * (a - b - c + d);
  }
  return out;
}
