/** The drawing of each article, for the video game world: `<name>` and `<name>.card`. */
import type { APIRoute } from 'astro';
import { drawings } from '../../worlds/drawings';
import { card, page } from '../../worlds/game/pixels';

export const getStaticPaths = () =>
  drawings.flatMap(({ name, svg }) => [
    { params: { name }, props: { svg, draw: page } },
    { params: { name: `${name}.card` }, props: { svg, draw: card } },
  ]);

export const GET: APIRoute<{ svg: string; draw: typeof page }> = async ({ props }) =>
  new Response(new Uint8Array(await props.draw(props.svg)), { headers: { 'Content-Type': 'image/webp' } });
