import type { APIRoute } from 'astro';
import { publicOrigin } from '../lib/seo';

export const GET: APIRoute = () =>
  new Response(['User-agent: *', 'Allow: /', ...(publicOrigin ? ['', `Sitemap: ${new URL('/sitemap.xml', publicOrigin).href}`] : []), ''].join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
