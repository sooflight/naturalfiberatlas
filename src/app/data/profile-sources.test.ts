import { describe, expect, it } from "vitest";
import { profileSources, getProfileSources, formatSourceLine } from "./profile-sources";
import { dataSource } from "./data-provider";
import { fiberIndex } from "./atlas-data";
import { computePlateLayout } from "../utils/plate-layout";

describe("profile sources", () => {
  it("only references existing profiles and uses https links", () => {
    for (const [id, list] of Object.entries(profileSources)) {
      expect(dataSource.getFiberById(id), id).toBeTruthy();
      expect(list.length).toBeGreaterThan(0);
      for (const s of list) {
        expect(s.title.trim().length).toBeGreaterThan(3);
        if (s.url) expect(s.url.startsWith("https://"), s.url).toBe(true);
      }
    }
  });

  it("formats a citation line and returns [] for unknown ids", () => {
    expect(formatSourceLine({ title: "T", publisher: "P", year: "2020" })).toBe("T — P, 2020");
    expect(getProfileSources("not-a-profile")).toEqual([]);
    expect(getProfileSources(null)).toEqual([]);
  });

  it("adds a Sources card only to profiles that have sources", () => {
    const filtered = fiberIndex.filter((f) => f.status === "published");
    const withSources = Object.keys(profileSources)[0];
    const without = filtered.find((f) => getProfileSources(f.id).length === 0)!.id;
    for (const cols of [2, 5]) {
      const a = computePlateLayout(withSources, filtered, cols, { ratios: new Map() });
      const b = computePlateLayout(without, filtered, cols, { ratios: new Map() });
      expect([...a.plateAssignments.values()]).toContain("sources");
      expect([...b.plateAssignments.values()]).not.toContain("sources");
    }
  });
});
