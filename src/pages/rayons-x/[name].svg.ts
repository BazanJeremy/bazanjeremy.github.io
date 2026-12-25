/** The drawing of each article, as the scanner of the home page shows it. */
import type { APIRoute } from 'astro';
import { xray } from '../../worlds/xray/drawing';

// `bagage.svg` stands in for an article without a drawing.
const drawings = import.meta.glob<string>(
  ['../../content/blog/images/*.svg', '../../worlds/xray/images/bagage.svg'],
  { query: '?raw', import: 'default', eager: true }
);

export const getStaticPaths = () =>
  Object.entries(drawings).map(([path, svg]) => ({
    params: { name: path.split('/').pop()?.replace('.svg', '') },
    props: { svg },
  }));

export const GET: APIRoute<{ svg: string }> = ({ props }) => new Response(xray(props.svg));
