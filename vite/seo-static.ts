import path from 'path'
import fs from 'fs'

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

export type SeoStaticBundle = { robots: string; sitemap: string }

/**
 * Shared robots.txt + sitemap.xml body for dev middleware and production `closeBundle`.
 */
/** Canonical public origin; keep in sync with PRODUCTION_SITE_ORIGIN in src/app/config/site.ts. */
export const PRODUCTION_SITE_ORIGIN = 'https://naturalfiberatlas.com'

export interface SeoStaticOptions {
  /** Production build: fall back to the public origin instead of localhost when VITE_SITE_URL is unset. */
  isBuild?: boolean
  /** Exact profile ids to list. When omitted, falls back to every id in fiber-order.json (dev only). */
  fiberIds?: string[]
}

export function generateSeoStaticFiles(
  env: Record<string, string>,
  cwd: string = process.cwd(),
  options: SeoStaticOptions = {},
): SeoStaticBundle {
  const trimmed = (env.VITE_SITE_URL ?? '').trim().replace(/\/$/, '')
  const base = trimmed || (options.isBuild ? PRODUCTION_SITE_ORIGIN : 'http://localhost:3000')
  let fiberIds: string[] = options.fiberIds ?? []
  if (!options.fiberIds) {
    const fiberOrderPath = path.resolve(cwd, 'src/app/data/fiber-order.json')
    try {
      const raw = fs.readFileSync(fiberOrderPath, 'utf8')
      const parsed = JSON.parse(raw) as { global?: string[] }
      fiberIds = Array.isArray(parsed.global) ? parsed.global : []
    } catch {
      /* optional */
    }
  }

  const staticPaths = ['/', '/about']
  const locs = [
    ...staticPaths.map((p) => `${base}${p === '/' ? '/' : p}`),
    ...fiberIds.map((id) => `${base}/fiber/${encodeURIComponent(id)}`),
  ]
  const lastmod = new Date().toISOString().slice(0, 10)
  const urlEntries = locs
    .map(
      (loc) =>
        `  <url><loc>${escapeXml(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq></url>`,
    )
    .join('\n')

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`

  const robots = `User-agent: *
Allow: /

Disallow: /admin
Disallow: /workbench

Sitemap: ${base}/sitemap.xml
`

  return { robots, sitemap }
}
