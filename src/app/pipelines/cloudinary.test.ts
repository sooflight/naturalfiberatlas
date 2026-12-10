import { afterEach, describe, expect, it, vi } from "vitest";
import { CloudinaryPipeline } from "./cloudinary";

describe("CloudinaryPipeline", () => {
  const pipeline = new CloudinaryPipeline();

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("passes through non-cloudinary URLs when remote fetch is disabled", () => {
    vi.stubEnv("VITE_CLOUDINARY_FETCH_REMOTE", "false");
    const url = "https://example.com/images/fiber.jpg";
    expect(pipeline.transform(url, "grid")).toBe(url);
  });

  it("VITE_CLOUDINARY_FETCH_REMOTE=false forces passthrough regardless of build mode", () => {
    vi.stubEnv("VITE_CLOUDINARY_FETCH_REMOTE", "false");
    const url = "https://example.com/images/large-hero.jpg";
    expect(pipeline.transform(url, "lightbox")).toBe(url);
  });

  it("wraps remote https URLs when VITE_CLOUDINARY_FETCH_REMOTE is true", () => {
    vi.stubEnv("VITE_CLOUDINARY_FETCH_REMOTE", "true");
    const url = "https://example.com/images/fiber.jpg";
    const out = pipeline.transform(url, "grid");
    expect(out).toMatch(
      /^https:\/\/res\.cloudinary\.com\/dawxvzlte\/image\/fetch\/w_320,h_427,c_fill,f_auto,q_auto\/https%3A%2F%2Fexample\.com%2Fimages%2Ffiber\.jpg$/,
    );
  });

  it("unwraps stored image/fetch URLs to remote https by default (fetch-restricted Cloudinary accounts)", () => {
    vi.stubEnv("VITE_CLOUDINARY_FETCH_REMOTE", "true");
    const wrapped = pipeline.transform("https://example.com/x.jpg", "grid")!;
    expect(wrapped).toContain("/image/fetch/");
    expect(pipeline.transform(wrapped, "grid")).toBe("https://example.com/x.jpg");
  });

  it("decodes canonical fetch URLs to remote https when prefer fetch delivery is off", () => {
    const src =
      "https://res.cloudinary.com/demo/image/fetch/https%3A%2F%2Fexample.com%2Fx.jpg";
    expect(pipeline.transform(src, "grid")).toBe("https://example.com/x.jpg");
  });

  it("applies grid transforms to stored canonical fetch URLs when prefer fetch delivery is on", () => {
    vi.stubEnv("VITE_CLOUDINARY_PREFER_FETCH_DELIVERY", "true");
    const src =
      "https://res.cloudinary.com/demo/image/fetch/https%3A%2F%2Fexample.com%2Fx.jpg";
    expect(pipeline.transform(src, "grid")).toBe(
      "https://res.cloudinary.com/demo/image/fetch/w_320,h_427,c_fill,f_auto,q_auto/https%3A%2F%2Fexample.com%2Fx.jpg",
    );
  });

  it("replaces stale inline transforms on fetch URLs when prefer fetch delivery is on", () => {
    vi.stubEnv("VITE_CLOUDINARY_PREFER_FETCH_DELIVERY", "true");
    const withOld =
      "https://res.cloudinary.com/demo/image/fetch/w_10,h_10,c_fill,f_auto,q_auto/https%3A%2F%2Fexample.com%2Fx.jpg";
    expect(pipeline.transform(withOld, "lightbox")).toBe(
      "https://res.cloudinary.com/demo/image/fetch/w_1400,f_auto,q_auto/https%3A%2F%2Fexample.com%2Fx.jpg",
    );
  });

  it("applies the expected transform for known presets", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v123/atlas/fiber.jpg";
    const out = pipeline.transform(src, "grid");
    expect(out).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_320,h_427,c_fill,f_auto,q_auto/v123/atlas/fiber.jpg",
    );
  });

  it("applies navThumb as 4:3 for top-nav portal thumbnails", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v123/atlas/fiber.jpg";
    expect(pipeline.transform(src, "navThumb")).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_144,h_108,c_fill,f_auto,q_auto/v123/atlas/fiber.jpg",
    );
  });

  it("applies contactSheet as a square thumb for dense grids", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v123/atlas/fiber.jpg";
    expect(pipeline.transform(src, "contactSheet")).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_320,h_320,c_fill,f_auto,q_auto/v123/atlas/fiber.jpg",
    );
  });

  it("applies lightboxHi for large fullscreen hero delivery", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v123/atlas/fiber.jpg";
    expect(pipeline.transform(src, "lightboxHi")).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_2200,f_auto,q_auto/v123/atlas/fiber.jpg",
    );
  });

  it("does not double-apply transforms", () => {
    const transformed =
      "https://res.cloudinary.com/demo/image/upload/w_320,h_427,c_fill,f_auto,q_auto/v123/atlas/fiber.jpg";
    expect(pipeline.transform(transformed, "grid")).toBe(transformed);
  });

  it("passes through unknown presets unchanged", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v123/atlas/fiber.jpg";
    expect(pipeline.transform(src, "unknown-preset")).toBe(src);
  });
});

describe("stored transform segments", () => {
  const cloudinaryPipeline = new CloudinaryPipeline();
  const crop =
    "https://res.cloudinary.com/dawxvzlte/image/upload/c_crop,w_680,h_403,x_0,y_89/v1771619104/atlas/ximcswutj743kuvcxizg.jpg";

  it("applies the preset after a stored crop (crop first, then resize)", () => {
    expect(cloudinaryPipeline.transform(crop, "lqip")).toBe(
      "https://res.cloudinary.com/dawxvzlte/image/upload/c_crop,w_680,h_403,x_0,y_89/w_60,h_80,c_fill,f_auto,q_20/v1771619104/atlas/ximcswutj743kuvcxizg.jpg",
    );
  });

  it("is idempotent and leaves folder names alone", () => {
    const once = cloudinaryPipeline.transform(crop, "grid");
    expect(cloudinaryPipeline.transform(once, "grid")).toBe(once);
    expect(
      cloudinaryPipeline.transform("https://res.cloudinary.com/dawxvzlte/image/upload/atlas/x_y.jpg", "grid"),
    ).toBe("https://res.cloudinary.com/dawxvzlte/image/upload/w_320,h_427,c_fill,f_auto,q_auto/atlas/x_y.jpg");
  });
});

