# EYzii Film Production: official website

Astro, TypeScript, Tailwind CSS and GSAP. The result is a fully static site: no server and no database.

## Install and run

Needs Node.js 22.23.4 or newer.

```bash
cd website
npm install
npm run dev        # http://localhost:4321
npm run build      # type check, then build into dist/
npm run preview    # serve dist/
npm test           # browser tests (needs Playwright with Chromium)
```

## Change business details

Everything is in **`src/config/site.ts`**. Prices and amounts update the cards, the FAQ and both languages together.

| To change | Edit |
|---|---|
| Package price | `packages.starter.price`, `packages.master.price`, `packages.elite.price` |
| Number of videos | `packages.<name>.videos` |
| Elite advertising budget | `packages.elite.adSpend` (`total`, `days`, `perDay`) |
| WhatsApp number | `site.whatsapp` (digits only, e.g. `601151708303`) |
| Booking availability | `site.booking.status` |
| Promotion countdown | `site.promotion` |
| Social links | `site.social` |
| Domain | `site.url` |
| Analytics | `site.analytics` |

All wording is in `src/i18n/en.ts` and `src/i18n/ms.ts`. A missing translation stops the build.

### Booking availability

```ts
status: 'open'      // BOOKING OPEN
status: 'limited'   // LIMITED AVAILABILITY
status: 'full'      // FULLY BOOKED
```

The label, text and button all follow it. You can also change it without touching code: in Cloudflare Pages or Vercel, set the environment variable `PUBLIC_BOOKING_STATUS` to `open`, `limited` or `full`, then redeploy.

### Promotion countdown

```ts
promotion: { endsAt: '2027-03-31T23:59:59+08:00', title: { en: 'Launch offer', ms: 'Tawaran pelancaran' } }
```

It counts to that exact moment, disappears when it passes, and never restarts. `promotion: null` hides it. Use it only for a real offer.

### Booking notifications

Off by default. They show **real** activity only, from a JSON address you control:

```json
{ "events": [{ "id": "2027-001", "type": "enquiry", "at": "2027-01-15T14:30:00+08:00" }] }
```

- `type` is `enquiry` or `confirmed`. Do not put customer names or details in this file, because it is public.
- Simplest setup: create `public/bookings.json` and set `activityFeedUrl: '/bookings.json'`.
- Events older than 72 hours are ignored. Each visitor sees an event once, with its true age.
- To see the design, run `npm run dev` and open `/?demo=bookings`. The preview is labelled as a demonstration and does not exist in the published site.

### Social links

TikTok is linked. Instagram and Facebook show as text because their profile pages could not be confirmed automatically. Open each profile, then paste its address into `url`.

## Add the hero video

The hero currently shows a still image. Export your footage without sound, 8 to 15 seconds, and save it as:

| File | Size |
|---|---|
| `public/video/hero.mp4`, `hero.webm` | landscape, 1920×1080, under about 5 MB |
| `public/video/hero-mobile.mp4`, `hero-mobile.webm` | portrait, 720×1280, under about 2.5 MB |
| `src/assets/hero.jpg`, `src/assets/hero-mobile.jpg` | the first frame of each, used as the still image |

```bash
ffmpeg -i film.mov -an -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080" -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart public/video/hero.mp4
ffmpeg -i public/video/hero.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 public/video/hero.webm
```

Then set `hero.video` in `src/config/site.ts`, as shown in the comment there. For the portrait files, run the same commands with 720:1280.

Keep the main subject to the right on landscape and in the upper half on portrait, clear of the headline. The still image is shown alone when the visitor prefers reduced motion, is saving data, or the video cannot play. `hero.video: null` goes back to the still image.

## Add portfolio projects

Follow the example at the top of `src/config/portfolio.ts`. "Portfolio coming soon" is replaced by the project grid as soon as the list has one entry.

## Deploy

### Cloudflare Pages
1. Workers & Pages → Create → Pages → Connect to Git, then choose this repository.
2. Root directory: `website`. Build command: `npm run build`. Output directory: `dist`.
3. Environment variables: `NODE_VERSION` = `24`, and `SITE_URL` = your domain once you have it.

### Vercel
1. Add New → Project, then import this repository.
2. Root Directory: `website`. The framework is detected as Astro.
3. In Settings, choose Node.js 24.x. Add `SITE_URL` once you have your domain.

Both give HTTPS automatically. Until a domain is set, the site leaves out canonical URLs instead of inventing one.

## Structure

```
src/
  config/       site.ts (business settings), portfolio.ts, navigation.ts
  i18n/         en.ts, ms.ts
  layouts/      BaseLayout.astro (SEO, metadata, analytics)
  components/   one file per section, small shared parts in ui/
  scripts/      language, navigation, hero video, countdown, notifications, analytics, motion (GSAP)
  styles/       global.css (colours, type, component styles)
  pages/        /, /ms/, 404, sitemap.xml, robots.txt
public/         hero video, icons, share image, hosting headers
renders/        source of the 3D pictures (optional, Python)
tests/          e2e.mjs
```

Analytics events, once a provider is set: page visits, `package_click`, `whatsapp_click`, `booking_enquiry`, `language_select`, `explore_packages`. Plausible uses no cookies. GA4 does, so add a consent notice if you choose it.

The pictures were rendered for this site from the code in `renders/`, so there are no stock-photo licences to manage.
