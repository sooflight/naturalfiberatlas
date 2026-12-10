/**
 * plate-teaser.tsx — short text plates on phones.
 *
 * On two-column grids the detail plates are half the screen wide, so long prose there is
 * cramped and hyphenated. While `PlateTeaserContext` is true (set by GridView in its stacked
 * phone layout), text plates show a few lines and a "Read" cue; tapping the plate opens the
 * full-screen card with the whole text, as before.
 */

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export const PlateTeaserContext = createContext(false);

export function usePlateTeaser(): boolean {
  return useContext(PlateTeaserContext);
}

/** Lines of prose a teaser plate shows before the "Read" cue. */
export const TEASER_LINES = 6;

/** Up to `maxSentences` leading sentences of `text`, for a teaser that ends on a full stop. */
export function teaserSentences(text: string, maxSentences = 2): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?]+[.!?]+["”’)]*\s*/g);
  if (!sentences) return clean;
  return sentences.slice(0, maxSentences).join("").trim();
}

export function teaserClampStyle(lines: number = TEASER_LINES): CSSProperties {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
    hyphens: "manual",
    WebkitHyphens: "manual",
    overflowWrap: "normal",
    wordBreak: "normal",
  };
}

/** Prose clamped to `lines` lines, without hyphenation. */
export function TeaserText({
  children,
  lines = TEASER_LINES,
  className = "",
  style,
  lang,
}: {
  children: ReactNode;
  lines?: number;
  className?: string;
  style?: CSSProperties;
  lang?: string;
}) {
  return (
    <p lang={lang} className={className} style={{ ...style, ...teaserClampStyle(lines) }}>
      {children}
    </p>
  );
}

/** "Read" cue at the foot of a teaser plate; the whole plate is the tap target. */
export function TeaserCue({ label = "Read" }: { label?: string }) {
  return (
    <span
      aria-hidden="true"
      className="mt-auto inline-flex items-center gap-1 self-start uppercase tracking-[0.18em] text-white/55"
      style={{ fontSize: "10px", paddingTop: "10px" }}
    >
      {label}
      <ArrowUpRight size={11} strokeWidth={1.75} />
    </span>
  );
}
