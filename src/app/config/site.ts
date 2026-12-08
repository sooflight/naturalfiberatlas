/**
 * Public site URL for canonical / OG tags. Set VITE_SITE_URL in production
 * (e.g. https://example.com) so crawlers and shares resolve absolute URLs.
 */
const DEFAULT_DESCRIPTION =
  "Explore natural fibers, textiles, and dyes worldwide — profiles, sustainability context, and imagery in the Natural Fiber Atlas.";

export function getDefaultMetaDescription(): string {
  return DEFAULT_DESCRIPTION;
}

/** Canonical public origin. Used when VITE_SITE_URL is not set on a production build. */
export const PRODUCTION_SITE_ORIGIN = "https://naturalfiberatlas.com";

/** Cloudinary-hosted share image (1200×630) used when a page has no hero of its own. */
const DEFAULT_OG_IMAGE_SOURCE =
  "https://res.cloudinary.com/dawxvzlte/image/upload/v1775621143/atlas/vogpa6d4qwg4wqpzcdrn.jpg";

const OG_TRANSFORM = "w_1200,h_630,c_fill,g_auto,f_jpg,q_auto";

/**
 * Social cards need a raster image at roughly 1200×630. Cloudinary uploads can be
 * resized on the fly; anything else (third-party hotlinks, SVG) returns null.
 */
export function toShareImageUrl(src: string | undefined | null): string | null {
  if (!src) return null;
  const m = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i.exec(src.trim());
  if (!m) return null;
  const rest = m[2].replace(/^(?:[a-z]{1,3}_[^/]+\/)+(?=v\d+\/)/i, "");
  return `${m[1]}${OG_TRANSFORM}/${rest}`;
}

export function getSiteOrigin(): string {
  const fromEnv = import.meta.env.VITE_SITE_URL as string | undefined;
  if (fromEnv && fromEnv.trim() !== "") {
    try {
      return new URL(fromEnv).origin;
    } catch {
      /* fall through */
    }
  }
  /* Production builds always canonicalize to the public domain, including on *.vercel.app aliases. */
  if (import.meta.env.PROD) return PRODUCTION_SITE_ORIGIN;
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

export function absoluteUrl(pathOrUrl: string): string {
  const origin = getSiteOrigin();
  if (!origin) return pathOrUrl;
  try {
    return new URL(pathOrUrl, origin).href;
  } catch {
    return pathOrUrl;
  }
}

export function defaultOgImageUrl(): string {
  const custom = import.meta.env.VITE_OG_IMAGE_URL as string | undefined;
  if (custom && custom.trim() !== "") return custom.trim();
  return toShareImageUrl(DEFAULT_OG_IMAGE_SOURCE) ?? absoluteUrl("/favicon.svg");
}
