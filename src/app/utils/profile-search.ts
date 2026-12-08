/**
 * profile-search.ts — search across what a profile says, not only its name.
 *
 * A query matches when every word in it is found somewhere on the profile. Results are
 * ranked so name matches come first, then defining facts (type, tags, scientific name),
 * then places and uses, then body copy.
 */

export interface SearchableProfile {
  name: string;
  subtitle?: string;
  about?: string;
  category?: string;
  tags?: readonly string[];
  regions?: readonly string[];
  applications?: readonly string[];
  profilePills?: {
    scientificName?: string;
    plantPart?: string;
    handFeel?: string;
    fiberType?: string;
    era?: string;
    origin?: string;
  };
}

export interface ProfileSearchDoc {
  name: string;
  /** Defining facts: subtitle, tags, type, source, scientific name, category. */
  facts: string;
  /** Places, uses and names in other languages. */
  context: string;
  /** Body copy. */
  body: string;
}

/** Lowercase and strip accents so "abaca" finds "Abacá" and "pina" finds "Piña". */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function join(parts: ReadonlyArray<string | undefined>): string {
  return normalizeSearchText(parts.filter((p): p is string => !!p && p.trim() !== "").join(" · "));
}

export function buildProfileSearchDoc(
  profile: SearchableProfile,
  worldNames: readonly string[] = [],
): ProfileSearchDoc {
  const pills = profile.profilePills ?? {};
  return {
    name: normalizeSearchText(profile.name),
    facts: join([
      profile.subtitle,
      ...(profile.tags ?? []),
      pills.fiberType,
      pills.plantPart,
      pills.scientificName,
      pills.handFeel,
      profile.category,
    ]),
    context: join([pills.origin, ...(profile.regions ?? []), ...(profile.applications ?? []), ...worldNames]),
    body: join([profile.about]),
  };
}

/** True when `word` starts a word in `text` ("bast" finds "bast fiber", not "alabaster"). */
function startsWord(text: string, word: string): boolean {
  let from = 0;
  for (;;) {
    const at = text.indexOf(word, from);
    if (at === -1) return false;
    if (at === 0 || !/[a-z0-9]/.test(text[at - 1])) return true;
    from = at + 1;
  }
}

const MIN_WORD_FOR_BODY = 3;

function scoreWord(doc: ProfileSearchDoc, word: string): number {
  if (doc.name.startsWith(word)) return 100;
  if (startsWord(doc.name, word)) return 90;
  /* Substring of the name keeps the grid's original behaviour ("lin" finds "Flax Linen"). */
  if (doc.name.includes(word)) return 80;
  if (startsWord(doc.facts, word)) return 50;
  if (word.length >= MIN_WORD_FOR_BODY && startsWord(doc.context, word)) return 30;
  if (word.length >= MIN_WORD_FOR_BODY && startsWord(doc.body, word)) return 10;
  return 0;
}

/**
 * 0 when the profile does not match. Otherwise the weakest word's score, so a profile only
 * ranks high when every word of the query lands somewhere strong.
 */
export function scoreProfileSearch(doc: ProfileSearchDoc, query: string): number {
  const words = normalizeSearchText(query).split(" ").filter(Boolean);
  if (words.length === 0) return 0;
  let weakest = Infinity;
  for (const word of words) {
    const score = scoreWord(doc, word);
    if (score === 0) return 0;
    weakest = Math.min(weakest, score);
  }
  return weakest;
}
