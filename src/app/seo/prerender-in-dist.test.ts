/**
 * Post-build guard: every public profile must exist as real HTML in dist/.
 * Run after `vite build`. Skipped when dist/ has not been built so `npm test` works alone.
 */
import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { dataSource } from "../data/data-provider";
import { isPublicBrowseCatalogProfileId } from "../data/public-catalog-gate";

const dist = join(process.cwd(), "dist");
const distReady = existsSync(join(dist, "fiber"));
const read = (...p: string[]) => readFileSync(join(dist, ...p), "utf8");

describe.skipIf(!distReady)("prerendered output", () => {
  const all = dataSource.getFibers();
  const publicIds = all.filter((f) => isPublicBrowseCatalogProfileId(f.id, f.status)).map((f) => f.id);

  it("writes one indexable page per public profile with its own heading and metadata", () => {
    expect(publicIds.length).toBeGreaterThan(0);
    for (const id of publicIds) {
      const html = read("fiber", id, "index.html");
      const name = dataSource.getFiberById(id)!.name;
      expect(html, id).toContain(`<link rel="canonical" href="https://naturalfiberatlas.com/fiber/${encodeURIComponent(id)}" />`);
      expect(html, id).toMatch(/<h1>[^<]+<\/h1>/);
      expect(html, id).toContain(`<title>${name.replace(/&/g, "&amp;")} — Natural Fiber Atlas</title>`);
      expect(html, id).not.toContain('name="robots"');
      expect(html, id).toContain('<script type="module"');
    }
  });

  it("marks unlisted profile pages noindex", () => {
    const publicSet = new Set(publicIds);
    const unlisted = readdirSync(join(dist, "fiber")).filter((id) => !publicSet.has(id));
    for (const id of unlisted) {
      expect(read("fiber", id, "index.html"), id).toContain('<meta name="robots" content="noindex, follow" />');
    }
  });

  it("links every public profile from the home page and lists exactly those in the sitemap", () => {
    const home = read("index.html");
    const sitemap = read("sitemap.xml");
    for (const id of publicIds) {
      expect(home, id).toContain(`href="/fiber/${encodeURIComponent(id)}"`);
      expect(sitemap, id).toContain(`<loc>https://naturalfiberatlas.com/fiber/${encodeURIComponent(id)}</loc>`);
    }
    expect(sitemap.match(/<url>/g)?.length).toBe(publicIds.length + 2);
    expect(sitemap).not.toContain("localhost");
    expect(read("robots.txt")).toContain("Sitemap: https://naturalfiberatlas.com/sitemap.xml");
  });

  it("ships a noindex 404 shell that still boots the app", () => {
    const notFound = read("404.html");
    expect(notFound).toContain('<meta name="robots" content="noindex, follow" />');
    expect(notFound).toContain('<div id="root"></div>');
  });
});
