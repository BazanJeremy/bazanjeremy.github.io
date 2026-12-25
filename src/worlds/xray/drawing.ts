/**
 * The drawing of an article, as the scanner of the home page shows it.
 *
 * Same shapes, other matter: each one becomes a translucent body with a denser
 * edge, so that two objects crossing each other both show. It reads what the
 * drawings of the blog are made of: `fill` and `stroke` attributes in hex, on
 * simple shapes or on the groups around them.
 */

/** The screen of the scanner: `--paper` in `xray.css`. */
const PAPER = '#f3f6f7';

interface Matter {
  body: string;
  opacity: number;
  edge: string;
}

const nothing: Matter = { body: PAPER, opacity: 1, edge: PAPER };
const veil: Matter = { body: '#f3ce84', opacity: 0.6, edge: '#efc67e' };
const metal: Matter = { body: '#5b98e9', opacity: 0.66, edge: '#4483de' };

/** What each colour of the drawings turns into. Any other one is metal. */
const matters: Readonly<Record<string, Matter>> = {
  '#161b22': nothing, // the background: a hole, or a gap between two objects
  '#232a2f': veil,
  '#1e3230': veil,
  '#3a444e': metal,
  '#8b949e': { body: '#3a7ae1', opacity: 0.76, edge: '#2b66cf' },
  '#e6edf3': { body: '#f1a433', opacity: 0.8, edge: '#ea8f22' },
  '#4cbf88': { body: '#39ad73', opacity: 0.78, edge: '#2f9c66' },
  '#3ba873': { body: '#189256', opacity: 0.8, edge: '#1f8551' },
  '#08130d': { body: '#223075', opacity: 0.92, edge: '#1d2c66' },
};

/** Widths, in units of the drawing. */
const EDGE = 3;
const HALO = 2; // a thinner line is the halo behind the scene: no scanner sees it
const GAP = 5; // a wider line of background goes around the object, edge included
const TUBE = 9; // a wider line has an inside

type Attributes = Record<string, string | number>;

const read = (source: string): Attributes =>
  Object.fromEntries([...source.matchAll(/([\w:-]+)=(["'])(.*?)\2/gs)].map(([, name, , value]) => [name, value]));

const write = (name: string, attributes: Attributes, end = '') =>
  `<${name}${Object.entries(attributes)
    .map(([key, value]) => ` ${key}="${typeof value === 'number' ? +value.toFixed(2) : value}"`)
    .join('')}${end}>`;

export function xray(svg: string): string {
  /** What the open groups hand down to their shapes. */
  const groups = [{ fill: '', stroke: 'none', line: 1, light: 1, scale: 1 }];

  const redraw = (tag: string, closing: string, name: string, source: string) => {
    if (closing) {
      if (name !== 'g') return ''; // the shape is already closed
      groups.pop();
      return tag;
    }
    const { fill, stroke, 'stroke-width': width, 'fill-opacity': fillOpacity = 1, opacity = 1, ...rest } = read(source);
    const group = groups[groups.length - 1];
    const own = {
      fill: String(fill ?? group.fill).toLowerCase(),
      stroke: String(stroke ?? group.stroke).toLowerCase(),
      line: Number(width ?? group.line),
      light: group.light * Number(opacity) * Number(fillOpacity),
      // Edges keep the same width in a group drawn larger.
      scale: group.scale * Number(/scale\(([\d.]+)/.exec(String(rest.transform))?.[1] ?? 1),
    };
    // A beam of light is a nearly transparent shape: here, a veil.
    const beam = own.light < 0.2;
    const kept = beam || Number(opacity) === 1 ? rest : { ...rest, opacity };
    if (name === 'g') {
      groups.push(own);
      return write('g', kept);
    }

    const shape = (paint: Attributes) => write(name, { ...kept, ...paint }, '/');
    const outline = matters[own.stroke] ?? metal;
    const line = own.line * own.scale;
    const edge = EDGE / own.scale;

    // Without any `fill`, SVG paints in black, which does not show on a line.
    if (own.fill === 'none' || (own.fill === '' && own.stroke !== 'none')) {
      if (own.stroke === 'none' || line < HALO) return '';
      const outside = shape({ fill: 'none', stroke: outline.edge, 'stroke-width': own.line });
      if (outline === nothing || line < TUBE) return outside;
      const hollow = { stroke: PAPER, 'stroke-opacity': 1.25 * (1 - outline.opacity), 'stroke-width': own.line - 2 * edge };
      return outside + shape({ fill: 'none', ...hollow });
    }

    const matter = beam ? veil : (matters[own.fill || '#08130d'] ?? metal);
    const inside = { fill: matter.body, 'fill-opacity': matter.opacity };
    const edged = matter === nothing ? inside : { ...inside, stroke: matter.edge, 'stroke-width': edge };
    if (own.stroke === 'none') return shape(edged);
    const outlined = { stroke: outline.edge, 'stroke-width': own.line };
    if (outline === nothing && line > GAP) return shape({ fill: 'none', ...outlined }) + shape(edged);
    return shape({ ...inside, ...outlined });
  };

  return svg
    .replace(/<(\/?)(g|path|rect|circle|ellipse|line|polyline|polygon)\b([^>]*?)\/?>/g, redraw)
    .replace('<svg ', '<svg stroke-linejoin="round" ')
    .replace(/>\s+</g, '><');
}
