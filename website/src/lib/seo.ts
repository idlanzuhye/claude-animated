/** Best known public address: the configured domain, else the address the host gives this deployment. */
export const publicOrigin: string | null = import.meta.env.SITE || process.env.CF_PAGES_URL || null;
