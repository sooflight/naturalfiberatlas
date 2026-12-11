/**
 * Shared SEO text helpers used by the in-app SeoManager and the build-time
 * prerender (vite/prerender.ts) so both produce the same titles and descriptions.
 */

export const SEO_SITE_NAME = "Natural Fiber Atlas";

const MAX_DESCRIPTION = 160;

function firstSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const m = /^(.+?[.!?])(\s|$)/.exec(clean);
  return (m ? m[1] : clean).trim();
}

/** "Hemp — Strong bast fiber, minimal water. Hemp is one of humanity's oldest cultivated fibers…" */
export function buildProfileDescription(profile: {
  name: string;
  subtitle?: string;
  about?: string;
}): string {
  const lead = profile.subtitle ? `${profile.name}: ${profile.subtitle}.` : `${profile.name}.`;
  const sentence = profile.about ? firstSentence(profile.about) : "";
  const full = sentence ? `${lead} ${sentence}` : lead;
  if (full.length <= MAX_DESCRIPTION) return full;
  const cut = full.slice(0, MAX_DESCRIPTION - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : cut.length).replace(/[,;:—-]\s*$/, "")}…`;
}

export function buildProfileTitle(name: string): string {
  return `${name} — ${SEO_SITE_NAME}`;
}

/** Description for /about (kept distinct from the home page description). */
export const ABOUT_PAGE_DESCRIPTION =
  "About the Natural Fiber Atlas: a visual reference on natural fibers, textile techniques and natural dyes, researched and designed by sooflight.studio for designers, students and researchers.";
