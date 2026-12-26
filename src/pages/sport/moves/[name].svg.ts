/** Each movement of the body, instant after instant: the two languages share these files. */
import type { APIRoute } from 'astro';
import { drawMove, moveNames } from '../../../worlds/sport/figures';

export const getStaticPaths = () => moveNames.map((name) => ({ params: { name } }));

export const GET: APIRoute = ({ params }) =>
  new Response(drawMove(params.name ?? ''), { headers: { 'Content-Type': 'image/svg+xml' } });
