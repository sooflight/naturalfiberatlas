import { describe, expect, it } from "vitest";
import { generateSeoStaticFiles } from "../../../vite/seo-static";

describe("generateSeoStaticFiles", () => {
  it("uses the production origin on builds when VITE_SITE_URL is unset", () => {
    const { robots, sitemap } = generateSeoStaticFiles({}, process.cwd(), { isBuild: true, fiberIds: ["hemp"] });
    expect(robots).toContain("Sitemap: https://naturalfiberatlas.com/sitemap.xml");
    expect(sitemap).toContain("<loc>https://naturalfiberatlas.com/fiber/hemp</loc>");
    expect(sitemap).not.toContain("localhost");
  });

  it("lists only the ids it is given", () => {
    const { sitemap } = generateSeoStaticFiles({}, process.cwd(), { isBuild: true, fiberIds: ["hemp", "jute"] });
    expect(sitemap.match(/<url>/g)?.length).toBe(4);
  });

  it("honours VITE_SITE_URL and keeps localhost for the dev server", () => {
    expect(generateSeoStaticFiles({ VITE_SITE_URL: "https://example.org/" }, process.cwd(), { fiberIds: [] }).robots)
      .toContain("https://example.org/sitemap.xml");
    expect(generateSeoStaticFiles({}, process.cwd(), { fiberIds: [] }).robots).toContain("http://localhost:3000");
  });
});
