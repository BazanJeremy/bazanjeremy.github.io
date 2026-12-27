/**
 * The sounds of Japan, and the gesture each one goes with.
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
  filter,
  normalize,
  shape,
  silence,
  smooth,
  strike,
  swell,
  tone,
  wander,
  type Mode,
  type Samples,
} from '../sound/synth';

const { exp, min, pow } = Math;

/** A heavy cloth that is lifted: a breath that wavers. */
function cloth(): Samples {
  const fold = wander(71, 34);
  const sound = breath(0.46, 33, (t) => 380 + 900 * smooth(0, 0.3, t), 0.7, swell(0.16, 0.12));
  shape(sound, () => 0.35 + 0.9 * fold());
  add(sound, breath(0.4, 34, 240, 0.7, swell(0.13, 0.08), 'low'), 0, 0.3);
  return fadeOut(filter(sound, 'low', 3600), 0.06);
}

/** A bubble that rises: the smaller it is, in metres, the higher and the shorter it sounds. */
function bubble(radius: number, climb: number): Samples {
  const frequency = 3 / radius;
  const k = 0.13 / radius + 0.0072 * pow(radius, -1.5);
  return shape(
    tone(min(0.5, 7 / k), (t) => frequency * (1 + climb * k * t)),
    (t) => min(1, t / 0.0015) * exp(-k * t),
  );
}

/** The cloth goes into the vat: a splash, two big bubbles, then twenty-six small ones. */
function bath(): Samples {
  const sound = silence(0.98);
  const next = chance(43);
  add(sound, breath(0.32, 44, (t) => 1500 - 2600 * t, 0.5, decay(0.005, 0.2)), 0, 1.5);
  add(sound, breath(0.6, 45, 2400, 0.7, decay(0.015, 0.5), 'high'), 0.01, 0.3);
  add(sound, bubble(0.0112, 0.13), 0.05, 0.8);
  add(sound, bubble(0.0078, 0.12), 0.13, 0.65);
  for (let i = 0; i < 26; i++) {
    const u = pow(next(), 1.4);
    const small = bubble(0.0021 + 0.0052 * next(), 0.06 + 0.08 * next());
    add(sound, small, 0.09 + 0.72 * u, (0.16 + 0.42 * next()) * (1 - 0.7 * u));
  }
  return fadeOut(sound, 0.12);
}

/** The two notes of a platform, before an announcement. */
function station(): Samples {
  const bell = (f: number) => {
    const metal: readonly Mode[] = [
      [f, 1, 1],
      [f * 1.0012, 0.3, 1.1],
      [2 * f, 0.22, 0.6],
      [3 * f, 0.12, 0.4],
      [4 * f, 0.05, 0.25],
    ];
    return normalize(strike(1.1, metal, 5000));
  };
  const sound = add(add(silence(1.45), bell(659.26), 0, 0.95), bell(523.25), 0.36, 1);
  return fadeOut(shape(sound, (t) => smooth(0, 0.004, t)), 0.4);
}

// The first one is the gesture that the page asks for: it is also the first one computed.
play([
  { on: '.bath input', sound: bath, volume: 0.2382, from: 'press' },
  { on: '.panels input', sound: cloth, volume: 0.4633 },
  { on: '#part', sound: cloth, volume: 0.4633 },
  { on: '.journey input', sound: station, volume: 0.2021 },
]);
