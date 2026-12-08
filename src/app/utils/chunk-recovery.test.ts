import { describe, expect, it } from "vitest";
import { isRecoverableChunkLoadError } from "./chunk-recovery";

describe("isRecoverableChunkLoadError", () => {
  it("detects dynamic import fetch failures", () => {
    expect(
      isRecoverableChunkLoadError(
        new TypeError("Failed to fetch dynamically imported module: https://atlas.app/assets/about-abc123.js"),
      ),
    ).toBe(true);
  });

  it("detects JS MIME mismatch failures", () => {
    expect(
      isRecoverableChunkLoadError(
        new Error(
          `Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html".`,
        ),
      ),
    ).toBe(true);
  });

  it("ignores non-chunk runtime errors", () => {
    expect(isRecoverableChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isRecoverableChunkLoadError("Network timeout")).toBe(false);
  });
});
