/**
 * profile-hero-image.ts — one rule for which image leads a profile.
 *
 * A profile's `image` field is often a hotlinked original, while its gallery holds a
 * Cloudinary upload that the CDN can resize. The browse grid has always preferred that
 * upload; this module lets share images, static pages and warm-up use the same choice.
 */

import type { FiberProfile, GalleryImageEntry } from "../data/fibers";
import { mergeFiberGalleryWithFallback } from "../data/atlas-data";
import { isCloudinaryUploadDeliveryUrl } from "./admin/imageUrl";

export function pickPreferredProfileHeroImage(
  primaryGallery: readonly GalleryImageEntry[],
  mergedGallery: readonly GalleryImageEntry[],
  fallbackImage: string | undefined,
): string {
  const fallbackTrim = fallbackImage?.trim() ?? "";
  const firstPrimaryUrl = primaryGallery[0]?.url?.trim() ?? "";

  if (firstPrimaryUrl) {
    if (isCloudinaryUploadDeliveryUrl(firstPrimaryUrl)) return firstPrimaryUrl;
    const firstUploadInPrimary = primaryGallery
      .map((entry) => entry.url?.trim() ?? "")
      .find((url) => url && isCloudinaryUploadDeliveryUrl(url));
    if (firstUploadInPrimary) return firstUploadInPrimary;
    return firstPrimaryUrl;
  }

  const firstGalleryUrl = mergedGallery[0]?.url?.trim() ?? "";

  if (firstGalleryUrl && isCloudinaryUploadDeliveryUrl(firstGalleryUrl)) {
    return firstGalleryUrl;
  }

  const firstUploadInGallery = mergedGallery
    .map((entry) => entry.url?.trim() ?? "")
    .find((url) => url && isCloudinaryUploadDeliveryUrl(url));
  if (firstUploadInGallery) return firstUploadInGallery;

  return firstGalleryUrl || fallbackTrim;
}

/** The image that leads this profile everywhere: grid card, share card and static page. */
export function resolveProfileHeroImage(
  profile: Pick<FiberProfile, "id" | "image" | "galleryImages">,
): string {
  return pickPreferredProfileHeroImage(
    profile.galleryImages ?? [],
    mergeFiberGalleryWithFallback(profile.id, profile),
    profile.image,
  );
}
