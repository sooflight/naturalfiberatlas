import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlateTeaserContext, teaserSentences } from "./plate-teaser";
import { AboutPlate } from "./detail-plates";
import { dataSource } from "../data/data-provider";

describe("teaserSentences", () => {
  it("keeps whole leading sentences", () => {
    expect(teaserSentences("One fact. Two facts! Three? Four.", 2)).toBe("One fact. Two facts!");
  });
  it("returns text without sentence endings as is", () => {
    expect(teaserSentences("  no full stop here ")).toBe("no full stop here");
  });
});

describe("AboutPlate on phones", () => {
  const hemp = dataSource.getFiberById("hemp")!;

  it("shows the full text by default", () => {
    render(<AboutPlate fiber={hemp} />);
    expect(screen.queryByText("Read")).toBeNull();
    expect(screen.getByText(hemp.about)).toBeTruthy();
  });

  it("shows two sentences and a Read cue in teaser mode", () => {
    render(
      <PlateTeaserContext.Provider value={true}>
        <AboutPlate fiber={hemp} />
      </PlateTeaserContext.Provider>,
    );
    expect(screen.getByText("Read")).toBeTruthy();
    expect(screen.getByText(teaserSentences(hemp.about, 2))).toBeTruthy();
  });
});
