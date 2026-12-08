import { describe, expect, it } from "vitest";
import { buildProfileDescription, buildProfileTitle } from "./profile-seo";
import { toShareImageUrl } from "../config/site";
import { isRightSizedDelivery } from "../utils/image-warmup";

describe("buildProfileDescription", () => {
  it("leads with name and subtitle, then the first sentence of the body", () => {
    expect(
      buildProfileDescription({ name: "Jute", subtitle: "Tough & Tactile", about: "Golden bast fiber. More text here." }),
    ).toBe("Jute: Tough & Tactile. Golden bast fiber.");
  });

  it("stays within 160 characters and ends on a word boundary", () => {
    const d = buildProfileDescription({
      name: "Hemp",
      subtitle: "Strong Bast Fiber, Minimal Water",
      about:
        "Hemp is one of humanity's oldest cultivated fibers, with archaeological evidence of hemp textiles dating back over 10,000 years to Mesopotamia and ancient China.",
    });
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d.endsWith("…")).toBe(true);
    expect(d).not.toMatch(/\s…$/);
  });

  it("handles a profile with no subtitle or body", () => {
    expect(buildProfileDescription({ name: "Felt" })).toBe("Felt.");
  });
});

describe("buildProfileTitle", () => {
  it("appends the site name", () => {
    expect(buildProfileTitle("Hemp")).toBe("Hemp — Natural Fiber Atlas");
  });
});

describe("toShareImageUrl", () => {
  it("resizes Cloudinary uploads to a 1200×630 JPEG", () => {
    expect(toShareImageUrl("https://res.cloudinary.com/dawxvzlte/image/upload/v1/atlas/a.png")).toBe(
      "https://res.cloudinary.com/dawxvzlte/image/upload/w_1200,h_630,c_fill,g_auto,f_jpg,q_auto/v1/atlas/a.png",
    );
  });

  it("replaces a transform that is already present", () => {
    expect(
      toShareImageUrl("https://res.cloudinary.com/dawxvzlte/image/upload/w_320,h_427,c_fill/v1/atlas/a.jpg"),
    ).toBe("https://res.cloudinary.com/dawxvzlte/image/upload/w_1200,h_630,c_fill,g_auto,f_jpg,q_auto/v1/atlas/a.jpg");
  });

  it("returns null for images Cloudinary cannot resize", () => {
    expect(toShareImageUrl("https://i.pinimg.com/736x/a.jpg")).toBeNull();
    expect(toShareImageUrl(undefined)).toBeNull();
  });
});

describe("isRightSizedDelivery", () => {
  it("accepts Cloudinary URLs that carry a resize transform", () => {
    expect(
      isRightSizedDelivery("https://res.cloudinary.com/dawxvzlte/image/upload/w_24,h_32,c_fill,f_auto,q_10/v1/atlas/a.jpg"),
    ).toBe(true);
  });

  it("rejects originals and third-party hotlinks", () => {
    expect(isRightSizedDelivery("https://res.cloudinary.com/dawxvzlte/image/upload/v1/atlas/a.jpg")).toBe(false);
    expect(isRightSizedDelivery("https://i.pinimg.com/1200x/a.jpg")).toBe(false);
    expect(isRightSizedDelivery(undefined)).toBe(false);
  });
});
