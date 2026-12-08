import { describe, expect, it } from "vitest";
import { pickPreferredProfileHeroImage, resolveProfileHeroImage } from "./profile-hero-image";

const UPLOAD = "https://res.cloudinary.com/dawxvzlte/image/upload/v1/atlas/a.jpg";
const UPLOAD_2 = "https://res.cloudinary.com/dawxvzlte/image/upload/v1/atlas/b.jpg";
const HOTLINK = "https://example.com/original.jpg";

describe("pickPreferredProfileHeroImage", () => {
  it("keeps the first gallery image when it is a Cloudinary upload", () => {
    expect(pickPreferredProfileHeroImage([{ url: UPLOAD }, { url: HOTLINK }], [], HOTLINK)).toBe(UPLOAD);
  });

  it("prefers the first Cloudinary upload over a hotlinked first image", () => {
    expect(pickPreferredProfileHeroImage([{ url: HOTLINK }, { url: UPLOAD_2 }], [], HOTLINK)).toBe(UPLOAD_2);
  });

  it("falls back to the hotlink when the gallery has no upload", () => {
    expect(pickPreferredProfileHeroImage([{ url: HOTLINK }], [], UPLOAD)).toBe(HOTLINK);
  });

  it("uses the image field when there is no gallery", () => {
    expect(pickPreferredProfileHeroImage([], [], UPLOAD)).toBe(UPLOAD);
  });
});

describe("resolveProfileHeroImage", () => {
  it("leads with the gallery upload even when the image field is a hotlink", () => {
    expect(
      resolveProfileHeroImage({ id: "zz-test", image: HOTLINK, galleryImages: [{ url: HOTLINK }, { url: UPLOAD }] }),
    ).toBe(UPLOAD);
  });
});
