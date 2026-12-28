import type { APIRoute } from 'astro';
import { publicOrigin } from '../lib/seo';

export const GET: APIRoute = () => {
  const origin = publicOrigin ?? 'http://localhost:4321';
  const url = (path: string) => new URL(path, origin).href;
  const alternates = [['en', '/'], ['ms', '/ms/'], ['x-default', '/']]
    .map(([lang, path]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${url(path!)}"/>`)
    .join('');
  const entries = ['/', '/ms/'].map((path) => `<url><loc>${url(path)}</loc>${alternates}</url>`).join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
