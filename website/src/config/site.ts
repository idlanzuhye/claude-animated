/**
 * EYzii Film Production: business settings.
 * Prices, WhatsApp, availability, promotion, social links and hero media all live here.
 */

export type PackageId = 'starter' | 'master' | 'elite';
export type BookingStatus = 'open' | 'limited' | 'full';

export interface Package {
  id: PackageId;
  name: string;
  /** Selling price in RM. */
  price: number;
  /** Number of short-form videos. */
  videos: number;
  adsMonitoring: boolean;
  /** Advertising money included in the price. null = the client pays for advertising separately. */
  adSpend: { total: number; days: number; perDay: number } | null;
  recommended: boolean;
}

export const site = {
  name: 'EYzii Film Production',

  /** Final domain, e.g. 'https://www.example.com'. Leave empty until purchased. */
  url: '',

  /** International format, digits only. */
  whatsapp: '601151708303',

  /**
   * url: null shows the handle as plain text.
   * Paste the profile address once you have confirmed it opens the right account.
   */
  social: [
    { network: 'Instagram', handle: '@elanzuhye', url: null },
    { network: 'TikTok', handle: '@elanzuhye', url: 'https://www.tiktok.com/@elanzuhye' },
    { network: 'Facebook', handle: '@elanzuhye', url: null },
  ] as { network: string; handle: string; url: string | null }[],

  hero: {
    /**
     * null = the still image is shown. To use a video, put the files in public/video and set:
     * {
     *   desktop: { webm: '/video/hero.webm', mp4: '/video/hero.mp4' },
     *   mobile: { webm: '/video/hero-mobile.webm', mp4: '/video/hero-mobile.mp4' },
     * }
     */
    video: null as { desktop: VideoFiles; mobile: VideoFiles } | null,
  },

  booking: {
    /** 'open' | 'limited' | 'full' */
    status: 'open' as BookingStatus,

    /**
     * Address of a JSON file listing REAL booking activity. null = no notifications.
     * Format and rules are in the README.
     */
    activityFeedUrl: null as string | null,

    /** Activity older than this is never shown. */
    activityMaxAgeHours: 72,
  },

  /**
   * One genuine promotion. null = the countdown is not shown at all.
   * Example:
   * { endsAt: '2027-03-31T23:59:59+08:00', title: { en: 'Launch offer', ms: 'Tawaran pelancaran' } }
   */
  promotion: null as Promotion | null,

  analytics: {
    /** 'none' | 'plausible' (no cookies) | 'ga4' */
    provider: 'none' as 'none' | 'plausible' | 'ga4',
    /** Plausible: your domain. GA4: the G-XXXXXXX measurement ID. */
    id: '',
  },
} as const;

export interface VideoFiles {
  webm: string;
  mp4: string;
}

export interface Promotion {
  endsAt: string;
  title: { en: string; ms: string };
}

export const packages: Record<PackageId, Package> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    price: 199,
    videos: 1,
    adsMonitoring: false,
    adSpend: null,
    recommended: false,
  },
  master: {
    id: 'master',
    name: 'Master',
    price: 899,
    videos: 3,
    adsMonitoring: true,
    adSpend: null,
    recommended: true,
  },
  elite: {
    id: 'elite',
    name: 'Elite',
    price: 1999,
    videos: 8,
    adsMonitoring: true,
    adSpend: { total: 300, days: 10, perDay: 30 },
    recommended: false,
  },
};

export const rm = (n: number): string => `RM${n.toLocaleString('en-MY')}`;
