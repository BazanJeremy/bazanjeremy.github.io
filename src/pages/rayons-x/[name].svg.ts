/** The drawing of each article, as the scanner of the home page shows it. */
import type { APIRoute } from 'astro';
import { drawings } from '../../worlds/drawings';
import { xray } from '../../worlds/xray/drawing';

export const getStaticPaths = () => drawings.map(({ name, svg }) => ({ params: { name }, props: { svg } }));

export const GET: APIRoute<{ svg: string }> = ({ props }) => new Response(xray(props.svg));
