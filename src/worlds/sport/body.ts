/**
 * A body made of lines: a few segments between joints, each one a bundle of thin
 * strands. A movement is dozens of these bodies, one after the other.
 *
 * Every length is a share of the height of the body. An angle of 0 points down, 90 to
 * the front, 180 up. The movements are seen from the side: two dimensions are enough.
 */
export type Point = readonly [x: number, y: number];
type Pair = readonly [number, number];

/** A leg is known by its two angles, or by the place of its ankle: the knee follows. */
type Leg = (
  | { readonly ankle: Point; readonly bones?: undefined }
  | { readonly bones: Pair; readonly ankle?: undefined }
) & {
  /** Where the foot points. */
  readonly foot: number;
  /** The heel has come round: the knee bends the other way. */
  readonly turned?: boolean;
};

export interface Side {
  /** How far the shoulder and the hip of this side are from the middle. */
  readonly shoulder: number;
  readonly hip: number;
  /** The angles of the upper arm and of the forearm. */
  readonly arm: Pair;
  readonly leg: Leg;
}

export interface Pose {
  readonly hip: Point;
  /** How far the back and the head lean forward. */
  readonly back: number;
  readonly head: number;
  /** How far the shoulders turn, compared with the hips. */
  readonly twist: number;
  readonly lead: Side;
  readonly rear: Side;
}

/** How many strands for each part. */
export interface Weave {
  readonly trunk: number;
  readonly leg: number;
  readonly arm: number;
  readonly head: number;
}

export const lengths = {
  hand: 0.05,
  forearm: 0.146,
  upperArm: 0.186,
  trunk: 0.288,
  thigh: 0.245,
  shin: 0.246,
  head: 0.182,
} as const;

const radian = Math.PI / 180;
export const towards = (angle: number): Point => [Math.sin(angle * radian), Math.cos(angle * radian)];
const angleOf = (from: Point, to: Point) => Math.atan2(to[0] - from[0], to[1] - from[1]) / radian;
export const move = (from: Point, way: Point, by: number): Point => [from[0] + way[0] * by, from[1] + way[1] * by];
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixPair = (a: Pair, b: Pair, k: number): Pair => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x));

/** Each segment, from one end to the other: [place, thickness in front, thickness behind]. */
type Profile = readonly (readonly [number, number, number])[];
const trunk: Profile = [
  [-0.12, 0.02, 0.026],
  [0, 0.04, 0.045],
  [0.14, 0.062, 0.056],
  [0.34, 0.07, 0.06],
  [0.62, 0.05, 0.043],
  [0.84, 0.05, 0.052],
  [1, 0.05, 0.068],
  [1.1, 0.036, 0.06],
];
const trunkOfProfile: Profile = [
  [-0.06, 0.026, 0.03],
  [0.03, 0.046, 0.048],
  [0.16, 0.064, 0.058],
  [0.36, 0.068, 0.058],
  [0.62, 0.05, 0.043],
  [0.84, 0.05, 0.052],
  [1, 0.052, 0.066],
];
const thigh: Profile = [
  [-0.08, 0.03, 0.05],
  [0.12, 0.055, 0.066],
  [0.38, 0.054, 0.046],
  [0.7, 0.042, 0.034],
  [0.94, 0.034, 0.026],
];
const shin: Profile = [
  [0.1, 0.027, 0.031],
  [0.32, 0.022, 0.045],
  [0.62, 0.018, 0.03],
  [0.94, 0.015, 0.017],
];
const upperArm: Profile = [
  [0, 0.034, 0.034],
  [0.2, 0.037, 0.032],
  [0.55, 0.029, 0.027],
  [0.92, 0.019, 0.021],
];
const forearm: Profile = [
  [0.12, 0.024, 0.02],
  [0.35, 0.025, 0.018],
  [0.8, 0.014, 0.013],
];
const hand: Profile = [
  [0, 0.014, 0.012],
  [0.4, 0.019, 0.015],
  [0.8, 0.018, 0.016],
  [1, 0.006, 0.006],
];
/** From the neck to the crown: the face is in front. */
const head: Profile = [
  [0, 0.032, 0.026],
  [0.2, 0.031, 0.021],
  [0.3, 0.036, 0.05],
  [0.37, 0.042, 0.062],
  [0.46, 0.05, 0.06],
  [0.55, 0.055, 0.078],
  [0.63, 0.058, 0.061],
  [0.8, 0.055, 0.057],
  [0.93, 0.042, 0.036],
  [1, 0.004, 0.004],
];
/** The top of the foot, then its sole, from the ankle to the toes. */
const instep: readonly Point[] = [
  [0.012, 0.002],
  [0.05, 0.008],
  [0.09, 0.024],
  [0.12, 0.036],
];
const sole: readonly Point[] = [
  [-0.044, 0.008],
  [-0.04, 0.04],
  [0.045, 0.044],
  [0.114, 0.043],
];

interface Shape {
  readonly foot?: number;
  readonly twist?: number;
  readonly turned?: boolean;
}

/** The strands around a chain of segments: its front, its back, and what is between. */
function strandsAround(joints: readonly Point[], profiles: readonly Profile[], count: number, shape: Shape = {}) {
  const { foot, twist = 0, turned = false } = shape;
  const across = joints.slice(1).map((joint, i) => towards(angleOf(joints[i], joint) + 90));

  const rings = profiles.flatMap((profile, i) =>
    profile.map(([place, front, behind]) => {
      // Near a joint, a ring leans towards the next segment: the skin does not break.
      const [other, share] =
        place < 0.3 && i > 0
          ? [across[i - 1], (0.3 - place) / 0.6]
          : place > 0.7 && i < across.length - 1
            ? [across[i + 1], (place - 0.7) / 0.6]
            : [across[i], 0];
      const [x, y] = mixPair(across[i], other, share);
      const length = Math.hypot(x, y) || 1;
      return {
        centre: mixPair(joints[i], joints[i + 1], place),
        way: [x / length, y / length] as Point,
        front: turned ? behind : front,
        behind: turned ? front : behind,
        along: (i + place) / profiles.length,
      };
    })
  );

  return Array.from({ length: count }, (_, k) => {
    const turn = (180 * k) / (count - 1);
    const strand = rings.map(({ centre, way, front, behind, along }) => {
      const side = Math.cos((turn + twist * (1 - along)) * radian);
      return move(centre, way, side * (side > 0 ? front : behind));
    });
    if (foot !== undefined) {
      const inFront = (Math.cos(turn * radian) + 1) / 2;
      const top = turned ? 1 - inFront : inFront;
      const ankle = joints[joints.length - 1];
      const down = towards(turned ? foot + 90 : foot - 90);
      instep.forEach((point, j) => {
        const [forward, below] = mixPair(sole[j], point, top);
        strand.push(move(move(ankle, towards(foot), forward), down, below));
      });
    }
    return strand;
  });
}

/** The angles of the thigh and of the shin, between a hip and an ankle. */
function bend(hip: Point, ankle: Point, way: 1 | -1 = 1): Pair {
  const reach = Math.min(Math.hypot(ankle[0] - hip[0], ankle[1] - hip[1]), lengths.thigh + lengths.shin - 0.0005);
  const cosine = (lengths.thigh ** 2 + reach ** 2 - lengths.shin ** 2) / (2 * lengths.thigh * reach);
  const straight = angleOf(hip, ankle);
  const upper = straight + (way * Math.acos(clamp(cosine, -1, 1))) / radian;
  const knee = move(hip, towards(upper), lengths.thigh);
  return [upper, angleOf(knee, move(hip, towards(straight), reach))];
}

function limbs(side: Side, shoulders: Point, hips: Point, forward: Point) {
  const { arm, leg } = side;
  const shoulder = move(shoulders, forward, side.shoulder);
  const elbow = move(shoulder, towards(arm[0]), lengths.upperArm);
  const wrist = move(elbow, towards(arm[1]), lengths.forearm);
  const fingers = move(wrist, towards(arm[1]), lengths.hand);

  const hip = move(hips, forward, side.hip);
  const bones = leg.bones ?? bend(hip, leg.ankle, leg.turned ? -1 : 1);
  const knee = move(hip, towards(bones[0]), lengths.thigh);
  const ankle = move(knee, towards(bones[1]), lengths.shin);
  return {
    arm: [shoulder, elbow, wrist, fingers] as const,
    leg: [hip, knee, ankle] as const,
    foot: leg.turned ? -leg.foot : leg.foot,
    turned: leg.turned,
  };
}

export function jointsOf(pose: Pose) {
  const forward = towards(90 - pose.back);
  const shoulders = move(pose.hip, towards(180 - pose.back), lengths.trunk);
  return {
    hips: pose.hip,
    shoulders,
    crown: move(shoulders, towards(180 - pose.head), lengths.head),
    lead: limbs(pose.lead, shoulders, pose.hip, forward),
    rear: limbs(pose.rear, shoulders, pose.hip, forward),
  };
}

/** The strands of a body. Seen strictly from the side, one arm and one leg hide the others. */
export function strandsOf(pose: Pose, weave: Weave, view: 'turned' | 'profile' = 'turned'): Point[][] {
  const { hips, shoulders, crown, lead, rear } = jointsOf(pose);
  const armOf = ({ arm }: typeof lead) => strandsAround(arm, [upperArm, forearm, hand], weave.arm);
  const legOf = ({ leg, foot, turned }: typeof lead) => strandsAround(leg, [thigh, shin], weave.leg, { foot, turned });
  const headStrands = strandsAround([shoulders, crown], [head], weave.head);

  if (view === 'profile') {
    const body = [shoulders, ...lead.leg];
    return [
      ...strandsAround(body, [trunkOfProfile, thigh.slice(1), shin], weave.leg, { foot: lead.foot }),
      ...armOf(lead),
      ...headStrands,
    ];
  }
  return [
    ...armOf(rear),
    ...legOf(rear),
    ...strandsAround([shoulders, hips], [trunk], weave.trunk, { twist: pose.twist }),
    ...legOf(lead),
    ...armOf(lead),
    ...headStrands,
  ];
}

function mixLegs(from: Leg, to: Leg, k: number, hipFrom: Point, hipTo: Point): Leg {
  const foot = mix(from.foot, to.foot, k);
  if (from.ankle && to.ankle) {
    return { ankle: mixPair(from.ankle, to.ankle, k), foot, turned: (k > 0.5 ? to : from).turned };
  }
  return { bones: mixPair(from.bones ?? bend(hipFrom, from.ankle), to.bones ?? bend(hipTo, to.ankle), k), foot };
}

/** What is between two poses, `k` going from 0 to 1. */
export function mixPoses(from: Pose, to: Pose, k: number): Pose {
  const side = (a: Side, b: Side): Side => ({
    shoulder: mix(a.shoulder, b.shoulder, k),
    hip: mix(a.hip, b.hip, k),
    arm: mixPair(a.arm, b.arm, k),
    leg: mixLegs(a.leg, b.leg, k, from.hip, to.hip),
  });
  return {
    hip: mixPair(from.hip, to.hip, k),
    back: mix(from.back, to.back, k),
    head: mix(from.head, to.head, k),
    twist: mix(from.twist, to.twist, k),
    lead: side(from.lead, to.lead),
    rear: side(from.rear, to.rear),
  };
}

/** Smooth curves through points: whole numbers, each one counted from the one before. */
export function toPath(curves: readonly (readonly Point[])[], scale = 1, origin: Point = [0, 0]): string {
  const pair = ([x, y]: Point) => `${x}${y < 0 ? '' : ' '}${y}`;
  const spaced = (text: string) => (text.startsWith('-') ? text : ` ${text}`);
  return curves
    .map((curve) => {
      const points = curve.map(([x, y]): Point => [
        Math.round(x * scale + origin[0]),
        Math.round(y * scale + origin[1]),
      ]);
      let at = points[0];
      let path = `M${pair(at)}`;
      for (let i = 1; i < points.length - 1; i++) {
        const bent = points[i];
        const next = points[i + 1];
        const end: Point =
          i === points.length - 2 ? next : [Math.round((bent[0] + next[0]) / 2), Math.round((bent[1] + next[1]) / 2)];
        const control = pair([bent[0] - at[0], bent[1] - at[1]]);
        path += (i === 1 ? `q${control}` : spaced(control)) + spaced(pair([end[0] - at[0], end[1] - at[1]]));
        at = end;
      }
      return path;
    })
    .join('');
}

/** A colour along a scale of others, `k` going from 0 to 1. */
export function shade(k: number, ...colours: readonly string[]): string {
  const place = clamp(k, 0, 0.9999) * (colours.length - 1);
  const i = Math.floor(place);
  const channels = (colour: string) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
  const [from, to] = [channels(colours[i]), channels(colours[i + 1])];
  return `#${from.map((value, j) => Math.round(mix(value, to[j], place - i)).toString(16).padStart(2, '0')).join('')}`;
}
