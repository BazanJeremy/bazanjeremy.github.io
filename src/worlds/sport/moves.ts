/** Three movements: a front lever, the eight strikes of Muay Thai, a pull-up over a bar. */
import { clamp, jointsOf, lengths, mix, mixPair, mixPoses, move, towards, type Point, type Pose, type Side } from './body';

const smooth = (k: number) => k * k * (3 - 2 * k);

/* ---------- Front lever ---------- */

export const armLength = lengths.upperArm + lengths.forearm + lengths.hand;
/** How far the shoulders go behind the bar, so that the weight stays under it. */
const lean = 0.3;

/** From hanging (0) to horizontal (90): the hands are at the origin, the body is a rod. */
export function hold(angle: number): Pose {
  const x = lean * towards(angle)[0];
  const y = Math.sqrt(armLength ** 2 - x * x);
  const toTheBar = 180 - (Math.atan2(x, y) * 180) / Math.PI;
  const side: Side = {
    shoulder: 0,
    hip: 0,
    arm: [toTheBar, toTheBar],
    leg: { bones: [angle, angle], foot: angle + 22 },
  };
  return {
    hip: move([-x, y], towards(angle), lengths.trunk),
    back: -angle,
    head: -angle + Math.max(0, angle - 45) * 0.16,
    twist: 0,
    lead: side,
    rear: side,
  };
}

/* ---------- Eight strikes ---------- */

/** On guard: the opponent is on the right, the ground at zero. */
const guard: Pose = {
  hip: [0, -0.505],
  back: 7,
  head: 14,
  twist: 0,
  lead: { shoulder: 0.055, hip: 0.025, arm: [58, 163], leg: { ankle: [0.15, -0.044], foot: 90 } },
  rear: { shoulder: -0.05, hip: -0.025, arm: [30, 168], leg: { ankle: [-0.19, -0.066], foot: 72 } },
};
type Change = Partial<Omit<Pose, 'lead' | 'rear'>> & { readonly lead?: Partial<Side>; readonly rear?: Partial<Side> };
const from = (change: Change): Pose => ({
  ...guard,
  ...change,
  lead: { ...guard.lead, ...change.lead },
  rear: { ...guard.rear, ...change.rear },
});

export interface Strike {
  readonly name: string;
  readonly side: 'lead' | 'rear';
  readonly part: 'fist' | 'elbow' | 'knee' | 'shin';
  /** When the body is wound up, out of 1. */
  readonly ready: number;
  readonly windUp: Pose;
  readonly hit: Pose;
  /** The higher it is, the later the strike gathers speed. */
  readonly snap: number;
}

/** In the order of the texts: each limb, the lead side then the rear one. */
export const strikes: readonly Strike[] = [
  {
    name: 'lead-fist',
    side: 'lead',
    part: 'fist',
    ready: 0.3,
    windUp: from({ hip: [-0.015, -0.498], back: 5, lead: { arm: [50, 160] } }),
    hit: from({
      hip: [0.08, -0.497],
      back: 13,
      twist: -30,
      lead: { shoulder: 0.062, arm: [88, 91], leg: { ankle: [0.25, -0.044], foot: 90 } },
      rear: { shoulder: -0.07, arm: [26, 170] },
    }),
    snap: 1.5,
  },
  {
    name: 'rear-fist',
    side: 'rear',
    part: 'fist',
    ready: 0.3,
    windUp: from({ hip: [-0.03, -0.495], back: 3, rear: { shoulder: -0.075, arm: [18, 160] } }),
    hit: from({
      hip: [0.075, -0.49],
      back: 16,
      twist: 60,
      lead: { shoulder: -0.06, hip: -0.02, arm: [40, 165] },
      rear: { shoulder: 0.105, hip: 0.035, arm: [93, 92], leg: { ankle: [-0.165, -0.098], foot: 42 } },
    }),
    snap: 1.5,
  },
  {
    name: 'lead-elbow',
    side: 'lead',
    part: 'elbow',
    ready: 0.3,
    windUp: from({ hip: [-0.01, -0.49], back: 4, lead: { arm: [38, 172] } }),
    hit: from({
      hip: [0.11, -0.5],
      back: 15,
      head: 12,
      twist: -40,
      lead: { arm: [102, 247], leg: { ankle: [0.26, -0.044], foot: 90 } },
      rear: { shoulder: -0.07, arm: [34, 168] },
    }),
    snap: 1.5,
  },
  {
    name: 'rear-elbow',
    side: 'rear',
    part: 'elbow',
    ready: 0.32,
    windUp: from({ hip: [0, -0.47], back: 12, rear: { arm: [5, 150] } }),
    hit: from({
      hip: [0.1, -0.515],
      back: 6,
      head: 2,
      twist: 60,
      lead: { shoulder: -0.05, hip: -0.02, arm: [36, 160], leg: { ankle: [0.17, -0.044], foot: 90 } },
      rear: { shoulder: 0.1, hip: 0.035, arm: [128, 268], leg: { ankle: [-0.1, -0.1], foot: 40 } },
    }),
    snap: 1.4,
  },
  {
    name: 'lead-knee',
    side: 'lead',
    part: 'knee',
    ready: 0.34,
    windUp: from({
      hip: [-0.03, -0.51],
      back: 6,
      lead: { leg: { bones: [30, -34], foot: 40 } },
      rear: { leg: { ankle: [-0.13, -0.05], foot: 84 } },
    }),
    hit: from({
      hip: [0.05, -0.585],
      back: -9,
      head: 4,
      twist: -25,
      lead: { shoulder: 0.02, hip: 0.045, arm: [-32, -6], leg: { bones: [98, -14], foot: 22 } },
      rear: { arm: [50, 160], leg: { ankle: [-0.03, -0.1], foot: 40 } },
    }),
    snap: 1.4,
  },
  {
    name: 'rear-knee',
    side: 'rear',
    part: 'knee',
    ready: 0.4,
    windUp: from({
      hip: [0.05, -0.515],
      back: 9,
      lead: { arm: [92, 126] },
      rear: { arm: [84, 122], leg: { bones: [18, -58], foot: 10 } },
    }),
    hit: from({
      hip: [0.17, -0.58],
      back: -25,
      head: 10,
      twist: 40,
      lead: { shoulder: 0.045, hip: -0.03, arm: [66, 118], leg: { ankle: [0.06, -0.1], foot: 40 } },
      rear: { shoulder: 0.02, hip: 0.055, arm: [56, 112], leg: { bones: [116, -30], foot: 8 } },
    }),
    snap: 1.4,
  },
  {
    name: 'lead-shin',
    side: 'lead',
    part: 'shin',
    ready: 0.4,
    windUp: from({
      hip: [-0.02, -0.52],
      back: 2,
      lead: { leg: { bones: [40, -34], foot: 6 } },
      rear: { leg: { ankle: [-0.1, -0.07], foot: 60 } },
    }),
    hit: from({
      hip: [0.02, -0.582],
      back: -20,
      head: 6,
      twist: -40,
      lead: { shoulder: -0.03, hip: 0.06, arm: [-40, -18], leg: { bones: [80, 99], foot: 116 } },
      rear: { shoulder: 0.045, hip: -0.02, arm: [54, 164], leg: { ankle: [-0.03, -0.1], foot: 40, turned: true } },
    }),
    snap: 1.25,
  },
  {
    name: 'rear-shin',
    side: 'rear',
    part: 'shin',
    ready: 0.42,
    windUp: from({
      hip: [0.05, -0.53],
      back: -2,
      rear: { shoulder: 0, arm: [20, 120], leg: { bones: [42, -44], foot: 0 } },
    }),
    hit: from({
      hip: [0.09, -0.584],
      back: -36,
      head: -8,
      twist: 60,
      lead: { shoulder: 0.05, hip: -0.03, arm: [48, 166], leg: { ankle: [0.05, -0.1], foot: 40, turned: true } },
      rear: { shoulder: -0.02, hip: 0.06, arm: [-46, -26], leg: { bones: [102, 124], foot: 140 } },
    }),
    snap: 1.2,
  },
];

/** The body during a strike, `t` going from 0 to 1. */
export function strikeAt({ ready, windUp, hit, snap }: Strike, t: number): Pose {
  return t <= ready
    ? mixPoses(guard, windUp, smooth(t / ready))
    : mixPoses(windUp, hit, ((t - ready) / (1 - ready)) ** snap);
}

/** What touches: the fist, the point of the elbow, the knee, the middle of the shin. */
export function contactAt(strike: Strike, t: number): Point {
  const { arm, leg } = jointsOf(strikeAt(strike, t))[strike.side];
  switch (strike.part) {
    case 'fist':
      return arm[3];
    case 'elbow':
      return arm[1];
    case 'knee':
      return leg[1];
    case 'shin':
      return mixPair(leg[1], leg[2], 0.6);
  }
}

/* ---------- Pull-up ---------- */

/** The bar is at the origin. */
const ground = 1.4;
type Body = Pick<Pose, 'hip' | 'back'> & Pick<Side, 'arm' | 'leg'>;
type Grip = readonly [handToElbow: number, elbowToShoulder: number, trunk: number, thigh: number, shin: number];

const onTheBar = ([toElbow, toShoulder, trunk, thigh, shin]: Grip): Body => {
  const wrist = move([0, 0], towards(toElbow), lengths.hand * 0.7);
  const elbow = move(wrist, towards(toElbow), lengths.forearm);
  const shoulder = move(elbow, towards(toShoulder), lengths.upperArm);
  return {
    hip: move(shoulder, towards(trunk), lengths.trunk),
    back: -trunk,
    arm: [toShoulder + 180, toElbow + 180],
    leg: { bones: [thigh, shin], foot: shin + 28 },
  };
};
const onTheGround = (x: number, height: number, back: number, arm: Side['arm'], foot = 90): Body => ({
  hip: [x, ground - height],
  back,
  arm,
  leg: { ankle: [-0.05, ground - (foot < 80 ? 0.11 : 0.044)], foot },
});

/** Standing, crouched, off the ground; then the bar in hand, and the body over it. */
const jump: readonly (readonly [at: number, body: Body, head: number])[] = [
  [0, onTheGround(-0.05, 0.53, 3, [2, 14]), 4],
  [0.13, onTheGround(-0.17, 0.34, 34, [-52, -34]), 18],
  [0.24, onTheGround(-0.05, 0.6, 3, [150, 168], 34), -8],
];
const climb: readonly (readonly [at: number, grip: Grip, head: number])[] = [
  [0.34, [0, 0, 4, -4, -14], -10],
  [0.42, [0, -2, 12, 14, 0], -6],
  [0.54, [-4, -66, 22, 34, 14], -4],
  [0.62, [-22, -128, 14, 40, 12], 4],
  [0.71, [-96, -214, -20, 26, -8], 24],
  [0.79, [-142, -262, -30, 8, -14], 26],
  [0.93, [-180, -183, -4, 2, -2], 6],
  [1, [-180, -181, -1, 2, 0], 2],
];
const asPose = ({ hip, back, arm, leg }: Body, head: number): Pose => {
  const side: Side = { shoulder: 0, hip: 0, arm, leg };
  return { hip, back, head: back + head, twist: 0, lead: side, rear: side };
};

/** From the ground to over the bar, `t` going from 0 to 1. */
export function pullUp(t: number): Pose {
  /** The two moments around `t`, and what is between them. */
  const around = <T>(moments: readonly (readonly [number, T, number])[]) => {
    let i = 0;
    while (i < moments.length - 2 && t > moments[i + 1][0]) i++;
    const [[start, before, headBefore], [end, after, headAfter]] = [moments[i], moments[i + 1]];
    return { i, k: clamp((t - start) / (end - start)), before, after, headBefore, headAfter };
  };
  const flowing = (k: number) => mix(k, smooth(k), 0.35);

  if (t > climb[0][0]) {
    const { k, before, after, headBefore, headAfter } = around(climb);
    const grip = before.map((angle, i) => mix(angle, after[i], flowing(k))) as unknown as Grip;
    return asPose(onTheBar(grip), mix(headBefore, headAfter, flowing(k)));
  }
  // The hands reach straight up for the bar.
  const [reach, grip, head] = climb[0];
  const caught: Body = { ...onTheBar(grip), arm: [180, 180] };
  const { i, k: time, before, after, headBefore, headAfter } = around([...jump, [reach, caught, head]]);
  const k = i < 2 ? smooth(time) : flowing(time);
  const pose = mixPoses(asPose(before, 0), asPose(after, 0), k);
  return { ...pose, head: pose.back + mix(headBefore, headAfter, k) };
}
