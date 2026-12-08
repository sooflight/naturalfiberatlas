import { describe, expect, it } from "vitest";
import { dataSource } from "./data-provider";
import { isPublicBrowseCatalogProfileId } from "./public-catalog-gate";

describe("see-also references", () => {
  it("only point at profiles that exist, so no related link opens a 404", () => {
    const all = dataSource.getFibers();
    const ids = new Set(all.map((f) => f.id));
    const broken = all
      .filter((f) => isPublicBrowseCatalogProfileId(f.id, f.status))
      .flatMap((f) => (f.seeAlso ?? []).filter((s) => !ids.has(s.id)).map((s) => `${f.id} -> ${s.id}`));
    expect(broken).toEqual([]);
  });
});
