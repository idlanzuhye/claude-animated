/**
 * Portfolio projects. While this list is empty the site shows "Portfolio coming soon".
 * Add real, client-approved work only.
 *
 * 1. Put a 16:9 cover image in src/assets/portfolio/
 * 2. Import it here and add an entry:
 *
 *    import cover from '../assets/portfolio/my-project.jpg';
 *
 *    {
 *      title: { en: 'Project title', ms: 'Tajuk projek' },
 *      service: 'service.promo',
 *      cover,
 *      alt: { en: 'What the picture shows', ms: 'Apa yang ada dalam gambar' },
 *      url: 'https://link-to-the-video',   // or null
 *    }
 */
import type { ImageMetadata } from 'astro';

export interface Project {
  title: { en: string; ms: string };
  service: 'service.promo' | 'service.product' | 'service.story' | 'service.social';
  cover: ImageMetadata;
  alt: { en: string; ms: string };
  url: string | null;
}

export const projects: Project[] = [];
