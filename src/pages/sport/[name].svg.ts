/** The drawing of each article, in the colours of a dawn, over the sky of the page. */
import type { APIRoute } from 'astro';
import { drawings, repaint, withoutHalo } from '../../worlds/drawings';

const palette = {
  background: '#ffffff',
  dark: '#e3ebe9',
  grey: '#9fb9bf',
  light: '#557684',
  white: '#0b1620',
  green: '#e8593c',
  deepGreen: '#c2432a',
  ink: '#0b1620',
  water: '#ffd98a',
};

export const getStaticPaths = () => drawings.map(({ name, svg }) => ({ params: { name }, props: { svg } }));

/** The sky is behind the drawing: its own paper goes away. */
const withoutPaper = (svg: string) => svg.replace(/<rect width="1200" height="440"[^>]*>/, '');

export const GET: APIRoute<{ svg: string }> = ({ props }) =>
  new Response(repaint(withoutPaper(withoutHalo(props.svg)), palette), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
