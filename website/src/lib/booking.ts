import { site, type BookingStatus } from '../config/site';

const STATUSES: readonly BookingStatus[] = ['open', 'limited', 'full'];

const fromEnv = import.meta.env.PUBLIC_BOOKING_STATUS as BookingStatus | undefined;
if (fromEnv && !STATUSES.includes(fromEnv)) {
  throw new Error(`PUBLIC_BOOKING_STATUS must be open, limited or full (got "${fromEnv}")`);
}
export const bookingStatus: BookingStatus = fromEnv || site.booking.status;

export const activityFeedUrl: string | null = import.meta.env.PUBLIC_BOOKING_FEED_URL || site.booking.activityFeedUrl;

const promo = site.promotion as { endsAt: string; title: { en: string; ms: string } } | null;
const endsAt: string | null = import.meta.env.PUBLIC_PROMO_ENDS_AT || promo?.endsAt || null;
if (endsAt && Number.isNaN(Date.parse(endsAt))) {
  throw new Error(`Promotion end date is not valid: "${endsAt}". Use e.g. 2027-03-31T23:59:59+08:00`);
}
export const promotion = endsAt
  ? { endsAt, title: promo?.title ?? { en: 'Current promotion', ms: 'Promosi semasa' } }
  : null;
