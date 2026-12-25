/**
 * The crests on the eight panels, in the manner of the ones printed on a shop curtain:
 * one shape, a strict symmetry, two colours. Each says something about its tool.
 * They are drawn in a square of 104, around its centre.
 */

const paper = '#f6f0e0';
/** The colour of the panel shows through. */
const cloth = 'var(--dye)';

const ring = `<circle r="47" fill="none" stroke="${paper}" stroke-width="4.5"/>`;

const feather = (turn: number) => `<g transform="scale(1.08) rotate(${turn})" stroke="${cloth}">
  <path d="M0-41C8-35 10-24 9.5 21L0 31L-9.5 21C-10-24-8-35 0-41Z" fill="${paper}" stroke-width="3"/>
  <path d="M-1.6-35H1.6V41H-1.6Z" fill="${paper}" stroke-width="1.7"/>
  <path d="M-10-16L-1.5-9M10-16L1.5-9M-10-10L-1.5-3M10-10L1.5-3M-10 5L-1.5 12M10 5L1.5 12M-10 11L-1.5 18M10 11L1.5 18" stroke-width="3"/>
</g>`;

/** A wave is five circles, one inside the other; the next row covers its lower half. */
const wave = (x: number, y: number) =>
  [21, 16.2, 11.4, 6.6, 3]
    .map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? cloth : paper}"${i ? '' : ` stroke="${cloth}" stroke-width="2.4"`}/>`)
    .join('');
const sea = [-2, -1, 0, 1, 2, 3, 4, 5]
  .flatMap((row) => [-2, -1, 0, 1].map((n) => wave(n * 42 + (row % 2 ? 21 : 0), row * 10.5 - 12)))
  .join('');

const crests: Record<string, string> = {
  // The weight of a balance, seen from above, with its two notches.
  EvalForge: `${ring}<circle r="36" fill="${paper}"/>
    <circle cx="-37" r="17" fill="${cloth}"/><circle cx="37" r="17" fill="${cloth}"/>
    <path d="M-13-25A28 28 0 0 1 13-25M-13 25A28 28 0 0 0 13 25" fill="none" stroke="${cloth}" stroke-width="3"/>
    <circle r="9.5" fill="${cloth}"/><circle r="4.5" fill="${paper}"/>`,
  // A letter, folded and knotted.
  testscribe: `<g fill="${paper}" stroke="${cloth}" stroke-width="2.6" stroke-linejoin="round">
    <path d="M-48 24L-39 7L6-15L15 4Z"/><path d="M48 24L39 7L-6-15L-15 4Z"/>
    <path d="M-17-29L17-29L26 3L0 19L-26 3Z"/><path d="M-17-29L26 3M17-29L-26 3"/>
    <path d="M-11-9L0-17L11-9L0 0Z" fill="${cloth}"/></g>
    <path d="M-44 23L-16 9M44 23L16 9" stroke="${cloth}" stroke-width="2"/>`,
  // Two crossed falcon feathers.
  skyguard: `${ring}${feather(42)}${feather(-42)}`,
  // The eye of a snake.
  'anomaly-sentinel': `<circle r="49" fill="${paper}"/><circle r="26" fill="${cloth}"/><circle r="11" fill="${paper}"/>`,
  // Waves: never twice the same one, always the same sea.
  flakysense: `<clipPath id="porthole"><circle r="42"/></clipPath><g clip-path="url(#porthole)">${sea}</g>${ring}`,
  // A gate.
  ReleaseGuard: `${ring}<g fill="${paper}">
    <path d="M-37-27Q0-19 37-27L34-16Q0-9-34-16Z"/><path d="M-30-13Q0-7 30-13L29-8Q0-2-29-8Z"/>
    <path d="M-28 4H28V11H-28Z"/><path d="M-20-9L-13-8L-14 33H-23ZM20-9L13-8L14 33H23Z"/>
    <path d="M-3.5-5H3.5V5H-3.5Z"/></g>`,
  // Three measures, one inside the other.
  loadlens: `<g fill="none" stroke="${paper}"><path stroke-width="7" d="M-43-43H43V43H-43Z"/>
    <path stroke-width="6" d="M-28.5-28.5H28.5V28.5H-28.5Z"/><path stroke-width="5" d="M-15-15H15V15H-15Z"/></g>
    <path d="M-4-4H4V4H-4Z" fill="${paper}"/>`,
  // A mallet.
  'claude-qa-toolkit': `${ring}<g fill="${paper}"><path d="M-5 8H5L6.5 37H-6.5Z"/>
    <path d="M-33-24Q-37-8-33 8H33Q37-8 33-24Z"/></g>
    <path d="M-22-25V9M22-25V9" stroke="${cloth}" stroke-width="3.4"/>
    <circle cy="-8" r="11" fill="${cloth}"/><circle cy="-8" r="6.5" fill="${paper}"/>
    <path d="M-6 17H6M-6.3 23H6.3" stroke="${cloth}" stroke-width="2.4"/>`,
};

export function crest(tool: string): string {
  if (!(tool in crests)) throw new Error(`No crest for the tool "${tool}": draw it in src/worlds/japan/crests.ts`);
  return crests[tool];
}
