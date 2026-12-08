import { describe, expect, it } from "vitest";
import { fibers } from "./fibers";

describe("fiber profile default status policy", () => {
  it("gives every profile a status, publishing fibers, textiles and dyes unless explicitly archived", () => {
    for (const profile of fibers) {
      expect(profile.status === "published" || profile.status === "archived", profile.id).toBe(true);
    }
  });

  it("publishes dye profiles that have a full write-up", () => {
    const dyes = fibers.filter((f) => f.category === "dye");
    const written = dyes.filter((f) => f.about.trim().split(/\s+/).length >= 40);
    expect(written.length).toBeGreaterThan(0);
    for (const dye of written) {
      expect(dye.status, dye.id).toBe("published");
    }
  });
});
