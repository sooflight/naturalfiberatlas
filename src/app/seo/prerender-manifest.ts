/**
 * prerender-manifest.ts — the data the build-time prerender needs, read through the
 * same data layer the app uses so static HTML can never drift from what React renders.
 *
 * Loaded by vite/prerender.ts through Vite's SSR module loader (never shipped to the browser).
 */

import { dataSource } from "../data/data-provider";
import { getProfileSources, type ProfileSource } from "../data/profile-sources";
import { isPublicBrowseCatalogProfileId } from "../data/public-catalog-gate";
import { CANONICAL_FIBER_ID_REDIRECTS } from "../data/fiber-id-redirects";
import {
  PRODUCTION_SITE_ORIGIN,
  defaultOgImageUrl,
  getDefaultMetaDescription,
  toShareImageUrl,
} from "../config/site";
import { resolveProfileHeroImage } from "../utils/profile-hero-image";
import { SEO_SITE_NAME, buildProfileDescription, buildProfileTitle } from "./profile-seo";

export interface PrerenderFact {
  label: string;
  value: string;
}

export interface PrerenderProfile {
  id: string;
  name: string;
  category: string;
  subtitle: string;
  title: string;
  description: string;
  /** True when the profile is in the public browse grid; false means reachable-by-link only. */
  isPublic: boolean;
  shareImage: string;
  /** Right-sized hero for the static page; null when the hero is not Cloudinary-hosted. */
  heroImage: string | null;
  about: string;
  facts: PrerenderFact[];
  tags: string[];
  process: Array<{ name: string; detail: string }>;
  anatomy: PrerenderFact[];
  care: PrerenderFact[];
  worldNames: string[];
  related: Array<{ id: string; name: string }>;
  sources: ProfileSource[];
}

export interface PrerenderManifest {
  siteName: string;
  origin: string;
  defaultDescription: string;
  defaultShareImage: string;
  profiles: PrerenderProfile[];
  redirects: Record<string, string>;
}

const EMPTY = /^(n\/?a|none|unknown|—|-|)$/i;

function fact(label: string, value: unknown): PrerenderFact | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (EMPTY.test(v)) return null;
  return { label, value: v };
}

function compact(list: Array<PrerenderFact | null>): PrerenderFact[] {
  return list.filter((f): f is PrerenderFact => f !== null);
}

function heroFor(src: string | undefined): string | null {
  if (!src) return null;
  const m = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i.exec(src.trim());
  if (!m) return null;
  const rest = m[2].replace(/^(?:[a-z]{1,3}_[^/]+\/)+(?=v\d+\/)/i, "");
  return `${m[1]}w_960,c_limit,f_auto,q_auto/${rest}`;
}

export function buildPrerenderManifest(): PrerenderManifest {
  const fibers = dataSource.getFibers();
  const byId = new Map(fibers.map((f) => [f.id, f]));
  const worldNames = dataSource.getWorldNames();
  const processData = dataSource.getProcessData();
  const anatomyData = dataSource.getAnatomyData();
  const careData = dataSource.getCareData();
  const fallbackShare = defaultOgImageUrl();

  const profiles: PrerenderProfile[] = fibers.map((f) => {
    const pills = f.profilePills ?? ({} as NonNullable<typeof f.profilePills>);
    const anatomy = anatomyData[f.id];
    const care = careData[f.id];
    const hero = resolveProfileHeroImage(f);
    return {
      id: f.id,
      name: f.name,
      category: f.category,
      subtitle: f.subtitle ?? "",
      title: buildProfileTitle(f.name),
      description: buildProfileDescription(f),
      isPublic: isPublicBrowseCatalogProfileId(f.id, f.status),
      shareImage: toShareImageUrl(hero) ?? fallbackShare,
      heroImage: heroFor(hero),
      about: f.about ?? "",
      facts: compact([
        fact("Scientific name", pills.scientificName),
        fact("Source", pills.plantPart),
        fact("Type", pills.fiberType),
        fact("Hand feel", pills.handFeel),
        fact("Origin", pills.origin),
        fact("Era", pills.era),
        fact("Regions", (f.regions ?? []).join(", ")),
        fact("Seasonality", f.seasonality),
        fact("Applications", (f.applications ?? []).join(", ")),
      ]),
      tags: f.tags ?? [],
      process: (processData[f.id] ?? []).filter((s) => s?.name && s?.detail),
      anatomy: anatomy
        ? compact([
            fact("Diameter", anatomy.diameter?.raw),
            fact("Cross section", anatomy.crossSection),
            fact("Surface", anatomy.surfaceTexture),
            fact("Staple length", anatomy.length?.raw),
            fact("Tensile strength", anatomy.tensileStrength?.raw),
            fact("Moisture regain", anatomy.moistureRegain?.raw),
          ])
        : [],
      care: care
        ? compact([
            fact("Washing", care.washing ?? care.washTemp),
            fact("Drying", care.drying ?? care.dryMethod),
            fact("Ironing", care.ironing ?? care.ironTemp),
            fact("Notes", care.specialNotes),
          ])
        : [],
      worldNames: (worldNames[f.id] ?? []).filter((n) => typeof n === "string" && n.trim() !== ""),
      sources: getProfileSources(f.id),
      related: (f.seeAlso ?? [])
        .map((s) => byId.get(s.id))
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => ({ id: r.id, name: r.name })),
    };
  });

  return {
    siteName: SEO_SITE_NAME,
    origin: PRODUCTION_SITE_ORIGIN,
    defaultDescription: getDefaultMetaDescription(),
    defaultShareImage: fallbackShare,
    profiles,
    redirects: { ...CANONICAL_FIBER_ID_REDIRECTS },
  };
}
