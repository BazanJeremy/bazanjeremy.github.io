/** The drawing of each article, dark on the paper of a lit lantern. */
import type { APIRoute } from 'astro';
import { drawings, repaint, withoutHalo } from '../../worlds/drawings';

const palette = {
  background: '#ffdfa0',
  dark: '#f3be6c',
  grey: '#8e6a45',
  light: '#5c4a48',
  white: '#1b2a52',
  green: '#14264a',
  deepGreen: '#1f3e73',
  ink: '#ffebc4',
  water: '#e9ae58',
};

export const getStaticPaths = () => drawings.map(({ name, svg }) => ({ params: { name }, props: { svg } }));

export const GET: APIRoute<{ svg: string }> = ({ props }) =>
  new Response(repaint(withoutHalo(props.svg), palette), { headers: { 'Content-Type': 'image/svg+xml' } });
