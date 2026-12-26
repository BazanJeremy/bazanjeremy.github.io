/** The drawing of each article, in the colours of a sunburst guitar. */
import type { APIRoute } from 'astro';
import { drawings, repaint } from '../../worlds/drawings';

const palette = {
  background: '#43110a',
  dark: '#5a1208',
  grey: '#97300d',
  light: '#f0740f',
  white: '#fff1d6',
  green: '#ffc04a',
  deepGreen: '#f0740f',
  ink: '#140705',
  water: '#7a1c09',
};

export const getStaticPaths = () => drawings.map(({ name, svg }) => ({ params: { name }, props: { svg } }));

export const GET: APIRoute<{ svg: string }> = ({ props }) =>
  new Response(repaint(props.svg, palette), { headers: { 'Content-Type': 'image/svg+xml' } });
