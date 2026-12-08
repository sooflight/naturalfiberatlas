/**
 * Syncs the visible mobile webview height to `--atlas-vvh` (px).
 *
 * `100dvh` / `min-h-dvh` track the layout viewport; on Android Chrome (and
 * similar), the bottom toolbar often paints over content because the layout
 * viewport can remain taller than the visual viewport. `visualViewport.height`
 * matches what the user actually sees, so the shell can size to it.
 *
 * When `visualViewport` is missing or unset, consumers fall back via
 * `var(--atlas-vvh, 100dvh)` or the prior `min-height` cascade in theme.css.
 */
export const ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR = "--atlas-vvh";
export const ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR = "--atlas-vv-bottom-occlusion";
export const ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR = "--atlas-vv-bottom-fallback-reserve";

/** Set on `document.documentElement` while the public atlas uses document scrolling on mobile (TopNav). */
export const ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS = "atlas-mobile-document-scroll";

const TOPNAV_SHELL_SELECTOR = '[data-atlas-viewport-shell="topnav"]';

function syncTopNavShellPixelSizing(
  documentScrollMode: boolean,
  heightPx: number | null,
): void {
  const shells = document.querySelectorAll<HTMLElement>(TOPNAV_SHELL_SELECTOR);
  for (const el of shells) {
    el.style.removeProperty("height");
    el.style.removeProperty("max-height");
    el.style.removeProperty("min-height");
    if (heightPx == null) continue;
    if (documentScrollMode) {
      el.style.minHeight = `${heightPx}px`;
    } else {
      el.style.height = `${heightPx}px`;
      el.style.maxHeight = `${heightPx}px`;
    }
  }
}

export function installAtlasVisualViewportHeightSync(): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const root = document.documentElement;
  const ua = window.navigator.userAgent;
  const isIOSWebKit = /iP(hone|ad|od)/.test(ua) && /WebKit/i.test(ua);
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    // Legacy iOS Safari standalone signal.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const shouldApplyIOSFallback = isIOSWebKit && !isStandalone;
  const apply = () => {
    const vv = window.visualViewport;
    if (!vv) {
      root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR);
      root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR);
      root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR);
      syncTopNavShellPixelSizing(
        root.classList.contains(ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS),
        null,
      );
      return;
    }
    /* Some engines disagree between layout (`innerHeight`) and visual height; use the smaller
     * so the shell never extends under browser chrome (e.g. Android Chrome bottom toolbar). */
    const h = Math.max(0, Math.min(vv.height, window.innerHeight));
    const layoutHeight = Math.max(window.innerHeight, root.clientHeight);
    const visibleBottom = vv.offsetTop + vv.height;
    const bottomOcclusion = Math.max(0, layoutHeight - visibleBottom);
    const keyboardLikelyOpen = vv.height < window.innerHeight * 0.75;
    const missingOcclusionFallback = shouldApplyIOSFallback && !keyboardLikelyOpen
      ? Math.max(0, 44 - bottomOcclusion)
      : 0;
    root.style.setProperty(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR, `${h}px`);
    root.style.setProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR, `${bottomOcclusion}px`);
    root.style.setProperty(
      ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR,
      `${missingOcclusionFallback}px`,
    );
    syncTopNavShellPixelSizing(root.classList.contains(ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS), h);
  };

  const applySoon = () => {
    apply();
    requestAnimationFrame(apply);
  };

  applySoon();

  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener("resize", applySoon);
    vv.addEventListener("scroll", applySoon);
  }
  window.addEventListener("resize", applySoon);
  window.addEventListener("orientationchange", applySoon);
  window.addEventListener("pageshow", applySoon);
  document.addEventListener("visibilitychange", applySoon);

  return () => {
    if (vv) {
      vv.removeEventListener("resize", applySoon);
      vv.removeEventListener("scroll", applySoon);
    }
    window.removeEventListener("resize", applySoon);
    window.removeEventListener("orientationchange", applySoon);
    window.removeEventListener("pageshow", applySoon);
    document.removeEventListener("visibilitychange", applySoon);
    root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_HEIGHT_VAR);
    root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_OCCLUSION_VAR);
    root.style.removeProperty(ATLAS_VISUAL_VIEWPORT_BOTTOM_FALLBACK_RESERVE_VAR);
    syncTopNavShellPixelSizing(
      root.classList.contains(ATLAS_MOBILE_DOCUMENT_SCROLL_HTML_CLASS),
      null,
    );
  };
}
