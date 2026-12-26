/**
 * The drawings of the articles, to be repainted in the colours of a world.
 *
 * They are all made of the nine colours below. A colour added to a drawing one
 * day stays as it is: it will look out of place, and break nothing.
 */
const colours = {
  background: '#161b22',
  dark: '#232a2f',
  grey: '#3a444e',
  light: '#8b949e',
  white: '#e6edf3',
  green: '#4cbf88',
  deepGreen: '#3ba873',
  ink: '#08130d',
  water: '#1e3230',
} as const;

export type Palette = Readonly<Record<keyof typeof colours, string>>;

// `bagage.svg` stands in for an article without a drawing.
const files = import.meta.glob<string>(['../content/blog/images/*.svg', './xray/images/bagage.svg'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

export const drawings = Object.entries(files).map(([path, svg]) => ({
  name: path.split('/').pop()?.replace('.svg', '') ?? '',
  svg,
}));

export function repaint(svg: string, palette: Palette): string {
  const paint = new Map<string, string>(
    Object.entries(colours).map(([role, colour]) => [colour, palette[role as keyof Palette]])
  );
  return svg.replace(/#[\da-f]{6}\b/gi, (colour) => paint.get(colour.toLowerCase()) ?? colour);
}

/** The five circles behind every drawing, for a world that has its own scenery. */
export const withoutHalo = (svg: string) =>
  svg.replace(/<g fill="none" stroke="#4cbf88" stroke-width="1.5">[\s\S]*?<\/g>/, '');
