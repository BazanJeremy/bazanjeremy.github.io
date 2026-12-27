/**
 * The sounds of the X-ray world, and the gesture each one goes with.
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
  normalize,
  room,
  shape,
  silence,
  smooth,
  strike,
  tone,
  type Mode,
  type Samples,
} from '../sound/synth';

const { PI, min, pow, sin } = Math;

/** A tray of hard plastic. */
const plastic: readonly Mode[] = [
  [128, 0.4, 0.12],
  [214, 0.6, 0.11],
  [318, 0.8, 0.1],
  [452, 1, 0.085],
  [618, 0.9, 0.07],
  [842, 0.8, 0.058],
  [1130, 0.6, 0.046],
  [1580, 0.4, 0.034],
];
/** The desk of the customs officer. */
const desk: readonly Mode[] = [
  [84, 0.9, 0.17],
  [149, 1, 0.14],
  [231, 0.85, 0.11],
  [368, 0.6, 0.085],
  [543, 0.5, 0.065],
  [812, 0.5, 0.05],
  [1240, 0.34, 0.036],
  [1890, 0.2, 0.026],
];

function bump(pitch: number, seed: number): Samples {
  const tray = plastic.map(([f, strength, seconds]): Mode => [f * pitch, strength, seconds]);
  return add(normalize(strike(0.2, tray, 1800)), breath(0.03, seed, 3200, 0.7, decay(0.0008, 0.02), 'low'), 0, 0.35);
}

function roller(k: number): Samples {
  const metal: readonly Mode[] = [
    [1840 * k, 1, 0.05],
    [2630 * k, 0.7, 0.04],
    [3910 * k, 0.4, 0.03],
    [980 * k, 0.4, 0.04],
  ];
  return normalize(strike(0.08, metal, 2e4));
}

/** A tray lands on the rollers, which turn slower and slower. */
function tray(): Samples {
  const sound = silence(0.72);
  add(sound, bump(1, 3));
  add(sound, bump(1.07, 4), 0.075, 0.75);
  let at = 0.12;
  let gap = 0.03;
  for (let i = 0; i < 9; i++) {
    add(sound, roller(1 + 0.04 * sin(i * 2.4)), at, 0.2 * pow(0.84, i));
    at += gap;
    gap *= 1.2;
  }
  return fadeOut(room(drive(sound, 1.7), 0.22, 0.12, 1), 0.05);
}

/** The motor of the belt starts, then stops, and its rollers knock four times. */
function belt(): Samples {
  const pace = (t: number) => smooth(0, 0.24, t) * (1 - smooth(0.68, 0.94, t));
  const motor = breath(0.96, 9, (t) => 260 + 420 * pace(t), 0.7, pace, 'low');
  const sound = shape(motor, (t) => 0.5 * (1 + 0.25 * sin(2 * PI * 7 * t)));
  [0.7, 1, 0.95, 0.6].forEach((volume, i) => {
    const at = 0.1 + 0.2 * i;
    add(sound, bump(0.8, 50 + i), at, 0.85 * volume);
    add(sound, bump(0.95, 60 + i), at + 0.042, 0.6 * volume);
  });
  return fadeOut(room(sound, 0.2, 0.1, 1), 0.04);
}

/** The two beeps of a machine that has found something. */
function found(): Samples {
  const beep = (frequency: number, seconds: number) => {
    const sound = silence(seconds);
    for (const [n, volume] of [[1, 1], [2, 0.18], [3, 0.07]]) add(sound, tone(seconds, n * frequency), 0, volume);
    return shape(sound, (t) => smooth(0, 0.006, t) * (1 - smooth(seconds - 0.035, seconds, t)));
  };
  return add(add(silence(0.3), beep(1174.7, 0.11)), beep(1568, 0.17), 0.125);
}

/** The stamp clicks, hits the desk, and its spring comes back. */
function stamp(): Samples {
  const sound = silence(0.46);
  add(sound, click(1, 13), 0, 0.5);
  add(sound, normalize(strike(0.3, desk, 2300)), 0.06, 1);
  add(sound, breath(0.05, 14, 800, 0.5, decay(0.001, 0.04)), 0.06, 0.6);
  add(sound, click(1.16, 15), 0.215, 0.45);
  add(sound, strike(0.2, [[3120, 1, 0.14], [3890, 0.6, 0.1]], 2e4), 0.22, 0.05);
  return fadeOut(room(drive(sound, 1.8), 0.22, 0.12, 1), 0.05);
}

/** Two clear notes: the way is open. */
const welcome = () => fadeOut(add(add(silence(0.98), chime(659.26, 0.7), 0, 0.85), chime(987.77, 0.85), 0.17, 1), 0.2);

/** Sixty-two teeth, faster in the middle, then the slider stops. */
function zip(): Samples {
  const sound = silence(0.52);
  const next = chance(19);
  let at = 0.005;
  for (let i = 0; i < 62; i++) {
    const u = i / 61;
    const volume = (0.35 + 0.65 * sin(PI * min(1, u * 0.62))) * (0.75 + 0.5 * next());
    const tooth: readonly Mode[] = [
      [2250 + 900 * u, 1, 0.011],
      [3750 + 1300 * u, 0.8, 0.009],
      [5900, 0.5, 0.006],
      [1150 + 300 * u, 0.5, 0.012],
    ];
    add(sound, strike(0.02, tooth, 2e4), at, 0.5 * volume);
    at += 0.0112 - 0.0062 * sin(PI * min(1, 0.12 + u * 0.75));
  }
  const cloth = breath(at, 21, 3000, 0.6, (t) => smooth(0, 0.05, t));
  add(sound, shape(cloth, (t) => 1 - smooth(at - 0.03, at, t)), 0, 0.09);
  add(sound, click(0.8, 22), at + 0.004, 0.6);
  return fadeOut(sound, 0.04);
}

// The first one is the gesture that the page asks for: it is also the first one computed.
play([
  { on: '#scan', sound: belt, volume: 0.6086, from: 'press' },
  { on: '#bug', sound: found, volume: 0.1045 },
  { on: '.bag button', sound: zip, volume: 0.3345 },
  { on: '.trays input', sound: tray, volume: 0.644 },
  { on: '.question input', sound: stamp, volume: 0.7358 },
  { on: '#door', sound: welcome, volume: 0.2179 },
]);
