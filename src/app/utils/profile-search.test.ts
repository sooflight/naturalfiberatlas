import { describe, expect, it } from "vitest";
import { buildProfileSearchDoc, normalizeSearchText, scoreProfileSearch } from "./profile-search";
import { dataSource } from "../data/data-provider";
import { isPublicBrowseCatalogProfileId } from "../data/public-catalog-gate";

const hemp = buildProfileSearchDoc(
  {
    name: "Hemp",
    subtitle: "Strong Bast Fiber, Minimal Water",
    about: "Derived from the stalks of Cannabis sativa. Stronger than cotton.",
    category: "fiber",
    tags: ["Bast", "Sustainable"],
    regions: ["China", "France"],
    applications: ["Rope & Cordage"],
    profilePills: { scientificName: "Cannabis Sativa", fiberType: "Bast Fiber", origin: "Central Asia" },
  },
  ["Chanvre", "Cáñamo"],
);

describe("scoreProfileSearch", () => {
  it("ranks name above facts above places above body copy", () => {
    const name = scoreProfileSearch(hemp, "hemp");
    const fact = scoreProfileSearch(hemp, "bast");
    const place = scoreProfileSearch(hemp, "france");
    const body = scoreProfileSearch(hemp, "cotton");
    expect(name).toBeGreaterThan(fact);
    expect(fact).toBeGreaterThan(place);
    expect(place).toBeGreaterThan(body);
    expect(body).toBeGreaterThan(0);
  });

  it("requires every word of the query to match", () => {
    expect(scoreProfileSearch(hemp, "bast france")).toBeGreaterThan(0);
    expect(scoreProfileSearch(hemp, "bast peru")).toBe(0);
  });

  it("ignores accents and case, and finds names in other languages", () => {
    expect(normalizeSearchText("  Abacá  PIÑA ")).toBe("abaca pina");
    expect(scoreProfileSearch(hemp, "canamo")).toBeGreaterThan(0);
    expect(scoreProfileSearch(hemp, "CHANVRE")).toBeGreaterThan(0);
  });

  it("matches whole-word starts outside the name, so short fragments stay quiet", () => {
    expect(scoreProfileSearch(hemp, "ord")).toBe(0);
    expect(scoreProfileSearch(hemp, "cord")).toBeGreaterThan(0);
    expect(scoreProfileSearch(hemp, "em")).toBeGreaterThan(0);
    expect(scoreProfileSearch(hemp, "")).toBe(0);
  });
});

describe("search over the bundled catalog", () => {
  const worldNames = dataSource.getWorldNames();
  const docs = dataSource
    .getFibers()
    .filter((f) => isPublicBrowseCatalogProfileId(f.id, f.status))
    .map((f) => ({ id: f.id, doc: buildProfileSearchDoc(f, worldNames[f.id] ?? []) }));
  const search = (q: string) =>
    docs
      .map((d) => ({ id: d.id, score: scoreProfileSearch(d.doc, q) }))
      .filter((d) => d.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((d) => d.id);

  it("puts the named profile first and still surfaces related ones", () => {
    const linen = search("linen");
    expect(linen[0]).toBe("flax-linen");
    expect(linen.length).toBeGreaterThan(1);
    expect(search("indigo")[0]).toBe("indigo");
  });

  it("finds profiles by type", () => {
    const bast = search("bast");
    expect(bast).toEqual(expect.arrayContaining(["hemp", "jute", "flax-linen"]));
  });
});
