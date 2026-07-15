import siteConfig from './site.json';

/**
 * TODO: replace `url` in site.json with the real domain once one is chosen
 * (ARCHITECTURE.md §15) — used for hreflang/canonical URLs and sitemap.xml.
 * scripts/lib/content-pipeline.mjs reads the same site.json for the sitemap,
 * so there is exactly one place to update.
 */
export const SITE_URL: string = siteConfig.url;

/** Updated by hand in site.json whenever the site's content changes meaningfully — not auto-derived. */
export const LAST_UPDATED: string = siteConfig.lastUpdated;
