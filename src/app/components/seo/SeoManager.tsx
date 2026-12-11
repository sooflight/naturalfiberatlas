import { useEffect } from "react";
import { useLocation } from "react-router";
import { dataSource } from "../../data/data-provider";
import { resolveProfileHeroImage } from "../../utils/profile-hero-image";
import {
  absoluteUrl,
  defaultOgImageUrl,
  getDefaultMetaDescription,
  getSiteOrigin,
  toShareImageUrl,
} from "../../config/site";
import { isPublicBrowseCatalogProfileId } from "../../data/public-catalog-gate";
import { ABOUT_PAGE_DESCRIPTION, buildProfileDescription } from "../../seo/profile-seo";
import { applyDocumentSeo } from "../../utils/document-seo";
import { parseFiberPath } from "../../utils/hash-routing";

const SITE_NAME = "Natural Fiber Atlas";

function pathWithQuery(pathname: string, search: string): string {
  if (!search || search === "?") return pathname;
  return `${pathname}${search.startsWith("?") ? search : `?${search}`}`;
}

export function SeoManager() {
  const location = useLocation();

  useEffect(() => {
    const origin = getSiteOrigin();
    const defaultDescription = getDefaultMetaDescription();
    let ogImage = defaultOgImageUrl();
    const path = pathWithQuery(location.pathname, location.search);
    const canonicalHref = origin ? new URL(path, origin).href : path;

    let title = SITE_NAME;
    let pageDescription = defaultDescription;
    let ogType: "website" | "article" = "website";
    let robots: string | null | undefined = undefined;
    let jsonLd: Record<string, unknown> | null = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      description: defaultDescription,
      url: origin ? `${origin}/` : "/",
    };

    if (location.pathname === "/about") {
      title = `About — ${SITE_NAME}`;
      pageDescription = ABOUT_PAGE_DESCRIPTION;
      robots = null;
      jsonLd = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: title,
        description: ABOUT_PAGE_DESCRIPTION,
        url: canonicalHref,
        isPartOf: { "@type": "WebSite", name: SITE_NAME },
      };
    } else {
      const fiberId = parseFiberPath(location.pathname);
      const fiber = fiberId ? dataSource.getFiberById(fiberId) : undefined;
      if (fiberId && !fiber) {
        title = `Page not found — ${SITE_NAME}`;
        pageDescription = defaultDescription;
        ogType = "website";
        robots = "noindex, nofollow";
        jsonLd = null;
      } else if (fiber) {
        title = `${fiber.name} — ${SITE_NAME}`;
        pageDescription = buildProfileDescription(fiber);
        ogType = "article";
        /* Profiles kept out of the browse grid stay reachable by link but are not indexed. */
        robots = isPublicBrowseCatalogProfileId(fiber.id, fiber.status) ? null : "noindex, follow";
        ogImage = toShareImageUrl(resolveProfileHeroImage(fiber)) ?? ogImage;
        jsonLd = {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: fiber.name,
          description: pageDescription,
          image: ogImage,
          url: canonicalHref,
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: origin ? `${origin}/` : "/" },
        };
      } else {
        robots = null;
      }
    }

    applyDocumentSeo(
      {
        title,
        description: pageDescription,
        canonicalHref: canonicalHref.startsWith("http") ? canonicalHref : absoluteUrl(path),
        ogImage,
        ogType,
        robots,
      },
      jsonLd,
    );
  }, [location.pathname, location.search]);

  return null;
}
