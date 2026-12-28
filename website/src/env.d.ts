interface ImportMetaEnv {
  readonly PUBLIC_BOOKING_STATUS?: string;
  readonly PUBLIC_PROMO_ENDS_AT?: string;
  readonly PUBLIC_BOOKING_FEED_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
interface Window {
  dataLayer?: unknown[];
  plausible?: (event: string, options?: { props: Record<string, string> }) => void;
}
