/**
 * The sounds of the guitar, and the gesture each one goes with.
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
  fadeOut,
  normalize,
  replay,
  room,
  silence,
  smooth,
  strike,
  RATE,
  type Mode,
  type Samples,
} from '../sound/synth';

const { PI, exp, min, pow, round, sin, sqrt, tanh } = Math;

/** The strings from the top of the drawing, the thinnest first, and how loud each one is. */
const strings = [329.63, 246.94, 196, 146.83, 110, 82.41];
const volumes = [0.2968, 0.3315, 0.4117, 0.512, 0.5554, 0.6844];

/** What the box of the guitar does to a frequency: its air, its top, its brightness. */
const near = (f: number, centre: number, q: number) => 1 / sqrt(1 + (q * (f / centre - centre / f)) ** 2);
const body = (f: number) =>
  (((f * f) / (f * f + 8100)) *
    (0.8 + 0.5 * near(f, 104, 5) + 0.6 * near(f, 199, 4) + 0.4 * near(f, 392, 2.2) + 0.5 * near(f, 2400, 0.9))) /
  sqrt(1 + (f / 5200) ** 2);

/** A knock on the top of the guitar. */
const knock: readonly Mode[] = [
  [99, 1, 0.2],
  [197, 0.9, 0.15],
  [239, 0.4, 0.13],
  [291, 0.5, 0.11],
  [384, 0.42, 0.095],
  [442, 0.3, 0.08],
  [561, 0.26, 0.065],
  [688, 0.2, 0.055],
  [912, 0.13, 0.045],
  [1190, 0.1, 0.035],
  [1630, 0.06, 0.025],
];

/** The same string serves several sounds: it is computed once. */
const known = new Map<string, Samples>();

/** A string plucked by a finger: each of its harmonics has its own strength and length. */
function pluck(frequency: number, { hardness = 2700, ring = 3, finger = true } = {}): Samples {
  const key = `${frequency} ${hardness} ${ring}`;
  let sound = known.get(key);
  if (sound) return sound;

  const next = chance(round(frequency * 7));
  const hard = hardness * (frequency < 200 ? 1.35 : 1);
  const modes: Mode[] = [];
  for (let n = 1; ; n++) {
    const f = n * frequency * sqrt(1 + 6e-5 * n * n);
    if (f > min(9500, hard * 5)) break;
    const strength = (sin(n * PI * 0.21) / n / (1 + (f / hard) ** 2)) * body(f) * (0.7 + 0.6 * next());
    const seconds = (0.75 + 0.5 * next()) / (1 / ring + (0.85 * (f / 1e3) ** 2) / 6.91);
    modes.push([f - 0.07, strength * 0.8, seconds * 0.62], [f * 1.0004 + 0.16, strength * 0.36, seconds * 1.25]);
  }
  // Pulled harder, a string starts a little sharp.
  sound = replay(normalize(strike(2.5, modes, 2e4)), (t) => 1 + 0.0016 * exp(-t / 0.05));
  if (finger) {
    add(sound, normalize(strike(0.25, knock, 900)), 0, 0.09);
    add(sound, breath(0.03, round(frequency), 2200, 0.8, decay(0.003, 0.02)), 0, 0.06);
  }
  known.set(key, sound);
  return sound;
}

const inRoom = (sound: Samples, fade: number) => fadeOut(room(sound, 0.5, 0.06, 1.6), fade);

/** Strings one after the other, `gap` seconds apart. */
function pick(notes: readonly (readonly [frequency: number, volume: number])[], gap: number, fade: number): Samples {
  const sound = silence(2.5);
  notes.forEach(([frequency, volume], i) => add(sound, pluck(frequency), i * gap, volume));
  return inRoom(sound, fade);
}

/** The peg is turned three times: the string starts a semitone and a half flat, and climbs. */
function tuning(): Samples {
  const string = pluck(196, { hardness: 3200, ring: 3.4 }).slice(0, 2.2 * RATE);
  const cents = (t: number) => 150 - 50 * smooth(0.22, 0.38, t) - 55 * smooth(0.5, 0.66, t) - 45 * smooth(0.78, 0.98, t);
  return fadeOut(
    replay(string, (t) => pow(2, -cents(t) / 1200)),
    0.7,
  );
}

/** A knuckle on the wood, and the six strings that answer very softly. */
function rapping(): Samples {
  const sound = silence(0.9);
  const wood = knock.map(([f, strength, seconds]): Mode => [f, strength * (f > 350 ? 2.1 : 1), seconds]);
  add(sound, normalize(strike(0.32, wood, 3200)));
  add(sound, breath(0.03, 31, 1100, 0.5, decay(0.001, 0.02)), 0, 0.5);
  normalize(sound).forEach((v, i) => (sound[i] = tanh(2.8 * v) / tanh(2.8)));
  for (const f of [...strings].reverse()) add(sound, pluck(f, { ring: 1.6, finger: false }), 0.01, 0.03);
  return fadeOut(sound, 0.35);
}

const verse = () =>
  pick([[146.83, 1], [220, 0.72], [293.66, 0.8], [369.99, 0.95], [293.66, 0.72], [220, 0.66]], 0.19, 0.7);
const chord = () => pick([[146.83, 0.9], [220, 0.8], [293.66, 0.9], [369.99, 1]], 0.042, 0.8);

// The first one is the gesture that the page asks for: it is also the first one computed.
play([
  { on: '#tune', sound: tuning, volume: 0.4135, from: 'press' },
  ...strings.map((frequency, i) => ({
    on: `#pluck-${i + 1}`,
    sound: () => inRoom(pluck(frequency).slice(0, 2.1 * RATE), 0.7),
    volume: volumes[i],
    always: true,
  })),
  { on: '.tools input', sound: rapping, volume: 0.8081 },
  { on: '#play', sound: verse, volume: 0.2853, from: 'press', held: true },
  { on: '#strum', sound: chord, volume: 0.215, always: true },
]);
