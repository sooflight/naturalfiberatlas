import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS,
  ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR,
  ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR,
  ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR,
  installAtlasVisualViewportHeightSync,
} from "./atlas-visual-viewport-height";

describe("installAtlasVisualViewportHeightSync", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR);
    document.documentElement.classList.remove(ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS);
    for (const el of document.querySelectorAll('[data-atlas-viewport-shell="topnav"]')) {
      el.remove();
    }
  });

  it("writes min(visualViewport.height, innerHeight) to --atlas-vvh and cleans up", () => {
    const windowAddSpy = vi.spyOn(window, "addEventListener");
    const windowRemoveSpy = vi.spyOn(window, "removeEventListener");
    const documentAddSpy = vi.spyOn(document, "addEventListener");
    const documentRemoveSpy = vi.spyOn(document, "removeEventListener");
    const vv = {
      height: 812,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 900);

    const uninstall = installAtlasVisualViewportHeightSync();

    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR).trim()).toBe(
      "812px",
    );
    expect(
      document.documentElement.style
        .getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR)
        .trim(),
    ).toBe("88px");
    expect(
      document.documentElement.style
        .getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR)
        .trim(),
    ).toBe("0px");
    expect(vv.addEventListener).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(vv.addEventListener).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(windowAddSpy).toHaveBeenCalledWith("pageshow", expect.any(Function));
    expect(documentAddSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));

    uninstall();
    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR)).toBe("");
    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR)).toBe(
      "",
    );
    expect(
      document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR),
    ).toBe("");
    expect(vv.removeEventListener).toHaveBeenCalled();
    expect(windowRemoveSpy).toHaveBeenCalledWith("pageshow", expect.any(Function));
    expect(documentRemoveSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });

  it("uses innerHeight when it is smaller than visualViewport.height", () => {
    const vv = {
      height: 900,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 812);

    const uninstall = installAtlasVisualViewportHeightSync();

    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR).trim()).toBe(
      "812px",
    );
    expect(
      document.documentElement.style
        .getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR)
        .trim(),
    ).toBe("0px");
    expect(
      document.documentElement.style
        .getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR)
        .trim(),
    ).toBe("0px");
    uninstall();
  });

  it("removes --atlas-vvh when visualViewport is missing", () => {
    vi.stubGlobal("visualViewport", undefined);
    document.documentElement.style.setProperty(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR, "999px");
    document.documentElement.style.setProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR, "42px");
    document.documentElement.style.setProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR, "44px");

    installAtlasVisualViewportHeightSync();

    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR)).toBe("");
    expect(document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR)).toBe(
      "",
    );
    expect(
      document.documentElement.style.getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR),
    ).toBe("");
  });

  it("adds fallback reserve on iOS Safari when occlusion is under-reported", () => {
    const originalUserAgent = window.navigator.userAgent;
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    vi.stubGlobal("innerHeight", 844);
    vi.stubGlobal("visualViewport", {
      height: 844,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    const uninstall = installAtlasVisualViewportHeightSync();

    expect(
      document.documentElement.style
        .getPropertyValue(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR)
        .trim(),
    ).toBe("44px");
    uninstall();
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: originalUserAgent,
    });
  });

  it("writes pixel height and max-height onto TopNav shell elements", () => {
    const shell = document.createElement("div");
    shell.setAttribute("data-atlas-viewport-shell", "topnav");
    document.body.appendChild(shell);

    const vv = {
      height: 812,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 900);

    const uninstall = installAtlasVisualViewportHeightSync();

    expect(shell.style.height).toBe("812px");
    expect(shell.style.maxHeight).toBe("812px");
    expect(shell.style.minHeight).toBe("");

    uninstall();
    expect(shell.style.height).toBe("");
    expect(shell.style.maxHeight).toBe("");
    document.body.removeChild(shell);
  });

  it("writes min-height (not fixed height) onto TopNav shell in document-scroll mode", () => {
    document.documentElement.classList.add(ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS);
    const shell = document.createElement("div");
    shell.setAttribute("data-atlas-viewport-shell", "topnav");
    document.body.appendChild(shell);

    const vv = {
      height: 700,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 700);

    const uninstall = installAtlasVisualViewportHeightSync();

    expect(shell.style.minHeight).toBe("700px");
    expect(shell.style.height).toBe("");
    expect(shell.style.maxHeight).toBe("");

    uninstall();
    document.body.removeChild(shell);
  });
});
