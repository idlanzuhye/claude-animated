import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { site } from './src/config/site';

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const domain = process.env.SITE_URL || site.url || (vercel ? `https://${vercel}` : undefined);

if (!domain) {
  console.warn('[eyzii] No domain configured yet: canonical URLs are left out. Set SITE_URL or site.url in src/config/site.ts.');
}

export default defineConfig({
  site: domain,
  output: 'static',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto' },
  vite: { plugins: [tailwindcss()] },
});
