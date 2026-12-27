/**
 * The sounds of the video game, and the gesture each one goes with.
 *
 * Jérémy chose them by ear, among two for each gesture, on 26.12.2026: a change in here
 * that is not a new choice must give the same samples.
 */
import { play } from '../sound/player';
import {
  add,
  breath,
  chance,
  chime,
  click,
  decay,
  drive,
  fadeOut,
  filter,
  noise,
  normalize,
  room,
  shape,
  silence,
  smooth,
  strike,
  swell,
  tone,
  wander,
  RATE,
  type Curve,
  type Mode,
  type Samples,
} from '../sound/synth';

const { PI, exp, pow, sin } = Math;

/** The wood catches, roars, then crackles twenty-four times. */
function fire(): Samples {
  const seconds = 0.98;
  const sound = silence(seconds);
  const next = chance(171);
  const waver = wander(172, 13);
  const flare = swell(0.2, 0.13);
  const roar: Curve = (t) => smooth(0, 0.17, t) * (1 - 0.62 * smooth(0.22, 0.5, t));
  const rumble: Curve = (t) => smooth(0, 0.12, t) * (1 - 0.5 * smooth(0.25, 0.6, t));
  const glow = breath(seconds, 173, (t) => 260 + 1500 * flare(t) + 260 * t, 0.7, roar, 'low');
  add(sound, shape(glow, () => 0.55 + 0.6 * waver()), 0, 0.75);
  add(sound, breath(seconds, 174, 170, 0.8, rumble, 'low'), 0, 0.34);
  for (let i = 0; i < 24; i++) {
    const at = 0.13 + 0.78 * next();
    const f = 900 * pow(5, next());
    const volume = 0.12 + 0.75 * next() ** 2.5;
    const crack = shape(filter(noise(0.02, 180 + i), 'band', f, 1.6), decay(0.0003, 0.004 + 0.012 * next()));
    add(sound, normalize(crack), at, volume);
  }
  return fadeOut(sound, 0.16);
}

/** What the bug gets, whatever hits it. */
function thud(to: Samples, at: number, volume = 1, seed = 201): void {
  add(to, shape(tone(0.2, (t) => 74 + 150 * exp(-t / 0.02)), decay(0.002, 0.14)), at, 0.55 * volume);
  add(to, breath(0.09, seed, 820, 0.55, decay(0.001, 0.075)), at, 0.85 * volume);
}

/** What each tool brings in the drawings, and how loud it hits. */
const weapons: Readonly<Record<string, readonly [volume: number, sound: (to: Samples) => void]>> = {
  // A hammer, on an anvil.
  EvalForge: [
    0.5086,
    (to) => {
      thud(to, 0, 0.8);
      const anvil = strike(
        0.5,
        [[517, 0.6, 0.38], [1312, 1, 0.3], [2241, 0.8, 0.22], [3384, 0.6, 0.16], [4725, 0.4, 0.1]],
        2e4,
      );
      add(to, normalize(anvil), 0.002, 0.5);
    },
  ],
  // A quill, thrown.
  testscribe: [
    0.2128,
    (to) => {
      add(to, breath(0.2, 211, (t) => 1800 + 16000 * t, 0.9, swell(0.09, 0.045)), 0, 0.55);
      add(to, breath(0.03, 212, 3200, 0.7, decay(0.001, 0.022), 'high'), 0.15, 0.5);
      thud(to, 0.15, 0.35);
    },
  ],
  // A shield.
  skyguard: [
    0.5935,
    (to) => {
      thud(to, 0, 0.8, 213);
      const plate = strike(
        0.35,
        [[184, 0.7, 0.16], [402, 0.9, 0.14], [713, 1, 0.16], [1668, 0.7, 0.14], [2390, 0.4, 0.1]],
        2e4,
      );
      add(to, normalize(plate), 0, 0.75);
    },
  ],
  // An eye, and its ray.
  'anomaly-sentinel': [
    0.1294,
    (to) => {
      const ray = tone(0.34, (t) => 1250 * pow(2, -t * 5.4) + 90 * sin(2 * PI * 27 * t));
      add(to, shape(ray, (t) => smooth(0, 0.02, t) * (1 - smooth(0.2, 0.34, t))), 0, 0.6);
      thud(to, 0.2, 0.55, 214);
    },
  ],
  // An hourglass, its sand and its magic.
  flakysense: [
    0.2085,
    (to) => {
      const next = chance(215);
      for (let i = 0; i < 60; i++) {
        const grain = shape(filter(noise(0.008, 216 + i), 'band', 3000 + 3500 * next(), 2), decay(0.0003, 0.005));
        add(to, grain, 0.26 * next(), 0.28);
      }
      [1568, 1244.5, 987.8].forEach((f, i) => add(to, chime(f, 0.25), i * 0.08, 0.4));
      thud(to, 0.25, 0.5, 217);
    },
  ],
  // A padlock.
  ReleaseGuard: [
    0.9227,
    (to) => {
      add(to, click(0.85, 218), 0, 0.6);
      add(to, click(0.62, 219), 0.085, 1);
      add(to, normalize(strike(0.2, [[260, 1, 0.09], [540, 0.6, 0.07]], 2e4)), 0.085, 0.6);
      thud(to, 0.09, 0.4, 220);
    },
  ],
  // A magnifying glass, that finds.
  loadlens: [
    0.1694,
    (to) => {
      const climb = tone(0.17, (t) => 420 * pow(2, t * 13));
      add(to, shape(climb, (t) => smooth(0, 0.03, t) * (1 - smooth(0.13, 0.17, t))), 0, 0.5);
      add(to, chime(1975.5, 0.4), 0.16, 0.5);
      thud(to, 0.16, 0.5, 221);
    },
  ],
  // A heavy book.
  'claude-qa-toolkit': [
    0.4323,
    (to) => {
      add(to, breath(0.12, 222, (t) => 900 + 12000 * t, 0.7, swell(0.05, 0.03)), 0, 0.45);
      thud(to, 0.1, 0.9, 223);
      add(to, breath(0.05, 224, 2600, 0.7, decay(0.001, 0.04), 'low'), 0.1, 0.5);
    },
  ],
};

function hit(weapon: (to: Samples) => void): Samples {
  const sound = silence(0.62);
  weapon(sound);
  return fadeOut(room(drive(sound, 1.5), 0.28, 0.12, 1.2), 0.08);
}

/** A great bell, in a great hall: a part of the map comes to light. */
function bell(): Samples {
  const sound = silence(1.9);
  const bronze = [
    [0.5, 0.5, 2.4],
    [0.502, 0.28, 2.4],
    [1, 0.75, 1.7],
    [1.2, 0.8, 1.5],
    [1.205, 0.35, 1.5],
    [1.5, 0.35, 1.1],
    [2, 1, 1.2],
    [2.006, 0.5, 1.2],
    [2.52, 0.35, 0.7],
    [3, 0.5, 0.7],
    [4.16, 0.35, 0.45],
    [5.43, 0.2, 0.3],
    [6.8, 0.12, 0.2],
  ].map(([times, strength, seconds]): Mode => [times * 220, strength, seconds]);
  add(sound, normalize(strike(1.9, bronze, 2600)));
  add(sound, shape(tone(0.3, (t) => 62 + 70 * exp(-t / 0.04)), decay(0.003, 0.25)), 0, 0.3);
  add(sound, breath(0.5, 231, 520, 0.6, swell(0.12, 0.1)), 0, 0.12);
  return fadeOut(room(sound, 0.7, 0.12, 1.8), 0.7);
}

/** The square wave of an old console, its corners rounded, so that it does not whistle. */
function square(seconds: number, frequency: number | Curve, wide: number): Samples {
  const sound = silence(seconds);
  const corner = (t: number, q: number) => {
    if (t < q) return (t /= q), t + t - t * t - 1;
    if (t > 1 - q) return (t = (t - 1) / q), t * t + t + t + 1;
    return 0;
  };
  let p = 0;
  for (let i = 0; i < sound.length; i++) {
    const q = (typeof frequency === 'function' ? frequency(i / RATE) : frequency) / RATE;
    sound[i] = (p < wide ? 1 : -1) + corner(p, q) - corner((p + 1 - wide) % 1, q) - (2 * wide - 1);
    p = (p + q) % 1;
  }
  return sound;
}

/** The tune of a victory: two voices and a bass. */
function fanfare(): Samples {
  const sound = silence(0.98);
  const note = (f: number, at: number, seconds: number, volume: number, wide = 0.25) => {
    const held: Curve = (t) => smooth(0, 0.002, t) * (1 - (0.45 * t) / seconds) * (1 - smooth(seconds - 0.02, seconds, t));
    add(sound, shape(square(seconds, f, wide), held), at, volume);
  };
  const bass = (f: number, at: number, seconds: number) => {
    const low = normalize(filter(square(seconds, f, 0.5), 'low', 700));
    add(sound, shape(low, (t) => smooth(0, 0.004, t) * (1 - smooth(seconds - 0.03, seconds, t))), at, 0.2);
  };
  for (const at of [0, 0.095, 0.19]) {
    note(523.25, at, 0.08, 0.38);
    note(523.25 * 1.26, at, 0.08, 0.22, 0.5);
  }
  note(698.46, 0.285, 0.13, 0.4);
  note(880, 0.285, 0.13, 0.22, 0.5);
  note(783.99, 0.42, 0.11, 0.4);
  const last: Curve = (t) => smooth(0, 0.002, t) * pow(1 - t / 0.42, 0.9);
  const trembling: Curve = (t) => 1046.5 * (1 + 0.005 * smooth(0.1, 0.2, t) * sin(2 * PI * 6 * t));
  add(sound, shape(square(0.42, trembling, 0.25), last), 0.53, 0.42);
  add(sound, shape(square(0.42, 659.26, 0.5), last), 0.53, 0.24);
  bass(130.81, 0, 0.27);
  bass(174.61, 0.285, 0.13);
  bass(196, 0.42, 0.1);
  bass(130.81, 0.53, 0.38);
  return fadeOut(filter(sound, 'low', 6500), 0.05);
}

// The first one is the gesture that the page asks for: it is also the first one computed.
play([
  { on: '#fire', sound: fire, volume: 0.3948, from: 'press' },
  ...Object.entries(weapons).map(([tool, [volume, weapon]]) => ({
    on: `#tool-${tool}`,
    sound: () => hit(weapon),
    volume,
  })),
  { on: '.steps input', sound: bell, volume: 0.3842 },
  { on: '#yes', sound: fanfare, volume: 0.2075 },
]);
