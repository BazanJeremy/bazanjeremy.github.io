/**
 * Where the notes of each tool go on its drawing (1100 × 520), in the order of
 * `xray.tools.notes` in the dictionaries.
 */
interface Place {
  /** What the note points at, in the units of the drawing. */
  readonly target: readonly [x: number, y: number];
  /** Where it is written, in % of the drawing, and on which side of that point. */
  readonly text: readonly [x: number, y: number, side: 'left' | 'right'];
}

export const places: Readonly<Record<string, readonly Place[]>> = {
  EvalForge: [
    { target: [240, 258], text: [-3, 34, 'left'] },
    { target: [858, 262], text: [103, 34, 'right'] },
    { target: [560, 150], text: [62, 6, 'right'] },
  ],
  testscribe: [
    { target: [450, 278], text: [8, 32, 'left'] },
    { target: [714, 196], text: [44, 6, 'left'] },
    { target: [900, 420], text: [103, 66, 'right'] },
  ],
  skyguard: [
    { target: [130, 246], text: [4, 18, 'left'] },
    { target: [640, 66], text: [74, 8, 'right'] },
    { target: [540, 418], text: [36, 92, 'left'] },
  ],
  'anomaly-sentinel': [
    { target: [542, 326], text: [-3, 62, 'left'] },
    { target: [188, 78], text: [-3, 12, 'left'] },
    { target: [960, 96], text: [103, 26, 'right'] },
  ],
  flakysense: [
    { target: [300, 220], text: [-3, 22, 'left'] },
    { target: [860, 226], text: [103, 34, 'right'] },
    { target: [250, 470], text: [-3, 90, 'left'] },
    { target: [840, 440], text: [103, 82, 'right'] },
  ],
  ReleaseGuard: [
    { target: [400, 312], text: [6, 34, 'left'] },
    { target: [520, 338], text: [6, 50, 'left'] },
    { target: [640, 362], text: [6, 66, 'left'] },
    { target: [744, 256], text: [88, 34, 'right'] },
  ],
  loadlens: [
    { target: [250, 410], text: [4, 52, 'left'] },
    { target: [470, 150], text: [14, 14, 'left'] },
    { target: [700, 90], text: [82, 14, 'right'] },
  ],
  'claude-qa-toolkit': [
    { target: [262, 150], text: [-3, 22, 'left'] },
    { target: [540, 200], text: [-3, 62, 'left'] },
    { target: [850, 150], text: [103, 26, 'right'] },
  ],
};
