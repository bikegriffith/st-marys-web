import type { APIRoute, GetStaticPaths } from 'astro';
import { docDownloads } from '../../lib/site';

// Copies each form and policy uploaded in Sanity into the built site as /docs/<file name>,
// so links stay on the school's own address and keep working if anything about Sanity changes.

export const getStaticPaths = (() =>
  docDownloads().map((d) => ({ params: { file: d.fileName }, props: { url: d.url } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const res = await fetch(props.url as string);
  if (!res.ok) throw new Error(`Couldn't download ${props.url} from Sanity (${res.status})`);
  return new Response(await res.arrayBuffer());
};
