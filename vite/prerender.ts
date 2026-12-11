/**
 * prerender.ts — writes real HTML for every route after `vite build`.
 *
 * The app is a client-rendered SPA, so without this every URL returns the same empty
 * shell. Crawlers and AI assistants that do not run JavaScript see nothing. This step
 * emits, into dist/:
 *
 *   index.html               home, with a linked list of every public profile
 *   about/index.html
 *   fiber/<id>/index.html    one per profile (unlisted profiles carry noindex)
 *   404.html                 served by Vercel with a real 404 status
 *   sitemap.xml, robots.txt  public profiles only, on the production origin
 *
 * Each page keeps the normal script tags, so React mounts over the static markup and the
 * experience is unchanged once JavaScript runs.
 *
 * Profile data is read through the app's own data layer via Vite's SSR module loader, so
 * the static pages always match what the app renders.
 */

import fs from 'fs'
import path from 'path'
import type { PrerenderManifest, PrerenderProfile } from '../src/app/seo/prerender-manifest'
import { generateSeoStaticFiles } from './seo-static'
import { ABOUT_PAGE_DESCRIPTION } from '../src/app/seo/profile-seo'

export const PRERENDER_CHILD_FLAG = 'NFA_PRERENDER_CHILD'

/** Unlisted profiles need at least this much body copy to earn a static (noindex) page. */
const MIN_UNLISTED_WORDS = 40

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function jsonLd(data: unknown): string {
  return `<script type="application/ld+json" data-atlas-seo="primary">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

const STATIC_STYLE = `<style data-nfa-static>
.nfa-static{box-sizing:border-box;max-width:46rem;margin:0 auto;padding:5.5rem 1.25rem 4rem;color:#e8e0d0;font-family:'PICA',ui-sans-serif,system-ui,sans-serif;line-height:1.65;font-size:16px}
.nfa-static a{color:#e8e0d0;text-underline-offset:.2em}
.nfa-static .crumb{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a79f93;margin:0 0 2rem}
.nfa-static .crumb a{color:#a79f93;text-decoration:none}
.nfa-static h1{font-size:clamp(2rem,6vw,3rem);font-weight:500;letter-spacing:.12em;text-transform:uppercase;line-height:1.15;margin:0 0 .5rem}
.nfa-static .sub{color:#c4bbb0;margin:0 0 2rem}
.nfa-static img{display:block;width:100%;max-width:30rem;height:auto;border-radius:12px;margin:0 0 2rem}
.nfa-static h2{font-size:13px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#a79f93;margin:2.5rem 0 .75rem}
.nfa-static p{margin:0 0 1rem}
.nfa-static dl{display:grid;grid-template-columns:minmax(8rem,auto) 1fr;gap:.35rem 1.25rem;margin:0}
.nfa-static dt{color:#a79f93}
.nfa-static dd{margin:0}
.nfa-static ol,.nfa-static ul{margin:0;padding-left:1.25rem}
.nfa-static li{margin:0 0 .5rem}
.nfa-static ul.index{list-style:none;padding:0;columns:2;column-gap:2rem}
@media(min-width:40rem){.nfa-static ul.index{columns:3}}
</style>`

function factList(facts: Array<{ label: string; value: string }>): string {
  return `<dl>${facts.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl>`
}

function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join('')
}

const CATEGORY_LABEL: Record<string, string> = { fiber: 'Fiber', textile: 'Textile', dye: 'Dye' }
const CATEGORY_PLURAL: Record<string, string> = { fiber: 'Fibers', textile: 'Textiles', dye: 'Dyes' }

function profileBody(p: PrerenderProfile, siteName: string): string {
  const parts: string[] = []
  parts.push(
    `<p class="crumb"><a href="/">${esc(siteName)}</a> / ${esc(CATEGORY_LABEL[p.category] ?? 'Profile')}</p>`,
  )
  parts.push(`<h1>${esc(p.name)}</h1>`)
  if (p.subtitle) parts.push(`<p class="sub">${esc(p.subtitle)}</p>`)
  if (p.heroImage) {
    parts.push(`<img src="${esc(p.heroImage)}" alt="${esc(p.name)}" width="960" height="1280" decoding="async" />`)
  }
  if (p.about) parts.push(`<h2>Identity</h2>${paragraphs(p.about)}`)
  if (p.facts.length) parts.push(`<h2>Properties</h2>${factList(p.facts)}`)
  if (p.tags.length) parts.push(`<h2>Characteristics</h2><p>${esc(p.tags.join(' · '))}</p>`)
  if (p.anatomy.length) parts.push(`<h2>Anatomy</h2>${factList(p.anatomy)}`)
  if (p.process.length) {
    parts.push(
      `<h2>Process</h2><ol>${p.process
        .map((s) => `<li><strong>${esc(s.name)}.</strong> ${esc(s.detail)}</li>`)
        .join('')}</ol>`,
    )
  }
  if (p.care.length) parts.push(`<h2>Care</h2>${factList(p.care)}`)
  if (p.worldNames.length) parts.push(`<h2>World names</h2><p>${esc(p.worldNames.join(' · '))}</p>`)
  if (p.related.length) {
    parts.push(
      `<h2>See also</h2><ul>${p.related
        .map((r) => `<li><a href="/fiber/${encodeURIComponent(r.id)}">${esc(r.name)}</a></li>`)
        .join('')}</ul>`,
    )
  }
  if (p.sources?.length) {
    parts.push(
      `<h2>Sources</h2><ol>${p.sources
        .map((s) => {
          const tail = [s.publisher, s.year].filter(Boolean).join(', ')
          const title = s.url
            ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>`
            : esc(s.title)
          return `<li>${title}${tail ? ` — ${esc(tail)}` : ''}</li>`
        })
        .join('')}</ol>`,
    )
  }
  parts.push(`<h2>Atlas</h2><p><a href="/">Browse all profiles</a> · <a href="/about">About the Atlas</a></p>`)
  return `<main class="nfa-static">${parts.join('')}</main>`
}

function homeBody(m: PrerenderManifest, publicProfiles: PrerenderProfile[]): string {
  const groups = ['fiber', 'textile', 'dye']
    .map((cat) => ({ cat, items: publicProfiles.filter((p) => p.category === cat) }))
    .filter((g) => g.items.length > 0)
  const lists = groups
    .map(
      (g) =>
        `<h2>${esc(CATEGORY_PLURAL[g.cat] ?? g.cat)}</h2><ul class="index">${g.items
          .map((p) => `<li><a href="/fiber/${encodeURIComponent(p.id)}">${esc(p.name)}</a></li>`)
          .join('')}</ul>`,
    )
    .join('')
  return `<main class="nfa-static"><h1>${esc(m.siteName)}</h1><p class="sub">${esc(m.defaultDescription)}</p>${lists}<h2>Atlas</h2><p><a href="/about">About the Atlas</a></p></main>`
}

function aboutBody(m: PrerenderManifest, publicCount: number): string {
  return `<main class="nfa-static"><p class="crumb"><a href="/">${esc(m.siteName)}</a> / About</p><h1>About</h1><p class="sub">A visual reference cataloguing the world's natural fibers and textiles.</p><p>Each profile documents origin, processing, material properties and cultural context, bridging traditional craft knowledge with modern material science. The Atlas currently holds ${publicCount} published profiles.</p><p><a href="/">Browse all profiles</a></p></main>`
}

interface PageHead {
  title: string
  description: string
  canonical?: string
  ogType: 'website' | 'article'
  ogImage: string
  robots?: string
  jsonLd?: unknown
}

function renderPage(template: string, head: PageHead, body: string): string {
  let html = template
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(head.title)}</title>`)
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${esc(head.description)}" />`,
  )
  const extra = [
    head.robots ? `<meta name="robots" content="${esc(head.robots)}" />` : '',
    head.canonical ? `<link rel="canonical" href="${esc(head.canonical)}" />` : '',
    `<meta property="og:title" content="${esc(head.title)}" />`,
    `<meta property="og:description" content="${esc(head.description)}" />`,
    head.canonical ? `<meta property="og:url" content="${esc(head.canonical)}" />` : '',
    `<meta property="og:type" content="${head.ogType}" />`,
    `<meta property="og:image" content="${esc(head.ogImage)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(head.title)}" />`,
    `<meta name="twitter:description" content="${esc(head.description)}" />`,
    `<meta name="twitter:image" content="${esc(head.ogImage)}" />`,
    head.jsonLd ? jsonLd(head.jsonLd) : '',
    body ? STATIC_STYLE : '',
  ]
    .filter(Boolean)
    .join('\n      ')
  html = html.replace('</head>', `  ${extra}\n    </head>`)
  if (body) {
    if (!html.includes('<div id="root"></div>')) {
      throw new Error('prerender: could not find <div id="root"></div> in dist/index.html')
    }
    html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)
  }
  return html
}

async function loadManifest(root: string): Promise<PrerenderManifest> {
  const { createServer } = await import('vite')
  const previous = { child: process.env[PRERENDER_CHILD_FLAG], admin: process.env.VITE_ENABLE_ADMIN }
  process.env[PRERENDER_CHILD_FLAG] = '1'
  /* Static pages always describe the public catalog, never admin drafts. */
  process.env.VITE_ENABLE_ADMIN = 'false'
  const server = await createServer({
    root,
    configFile: path.resolve(root, 'vite.config.ts'),
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const mod = (await server.ssrLoadModule('/src/app/seo/prerender-manifest.ts')) as {
      buildPrerenderManifest: () => PrerenderManifest
    }
    return mod.buildPrerenderManifest()
  } finally {
    await server.close()
    if (previous.child === undefined) delete process.env[PRERENDER_CHILD_FLAG]
    else process.env[PRERENDER_CHILD_FLAG] = previous.child
    if (previous.admin === undefined) delete process.env.VITE_ENABLE_ADMIN
    else process.env.VITE_ENABLE_ADMIN = previous.admin
  }
}

function write(file: string, contents: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, contents, 'utf8')
}

export interface PrerenderResult {
  publicProfiles: number
  unlistedProfiles: number
}

export async function prerenderSite(root: string, env: Record<string, string>): Promise<PrerenderResult> {
  const dist = path.resolve(root, 'dist')
  const templatePath = path.join(dist, 'index.html')
  const template = fs.readFileSync(templatePath, 'utf8')
  const m = await loadManifest(root)
  const origin = (env.VITE_SITE_URL ?? '').trim().replace(/\/$/, '') || m.origin
  const publicProfiles = m.profiles.filter((p) => p.isPublic)
  if (publicProfiles.length === 0) {
    throw new Error('prerender: no public profiles found; refusing to write an empty site')
  }
  const site = { '@type': 'WebSite', name: m.siteName, url: `${origin}/` }

  write(
    templatePath,
    renderPage(
      template,
      {
        title: m.siteName,
        description: m.defaultDescription,
        canonical: `${origin}/`,
        ogType: 'website',
        ogImage: m.defaultShareImage,
        jsonLd: { '@context': 'https://schema.org', ...site, description: m.defaultDescription },
      },
      homeBody(m, publicProfiles),
    ),
  )

  write(
    path.join(dist, 'about', 'index.html'),
    renderPage(
      template,
      {
        title: `About — ${m.siteName}`,
        description: ABOUT_PAGE_DESCRIPTION,
        canonical: `${origin}/about`,
        ogType: 'website',
        ogImage: m.defaultShareImage,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: `About — ${m.siteName}`,
          url: `${origin}/about`,
          isPartOf: site,
        },
      },
      aboutBody(m, publicProfiles.length),
    ),
  )

  let unlistedWritten = 0
  for (const p of m.profiles) {
    /* Unlisted stubs (navigation parents, empty drafts) have nothing to read; they still open
     * client-side through the 404.html app shell, but get no static page of their own. */
    if (!p.isPublic) {
      if (p.about.trim().split(/\s+/).length < MIN_UNLISTED_WORDS) continue
      unlistedWritten += 1
    }
    const url = `${origin}/fiber/${encodeURIComponent(p.id)}`
    write(
      path.join(dist, 'fiber', p.id, 'index.html'),
      renderPage(
        template,
        {
          title: p.title,
          description: p.description,
          canonical: url,
          ogType: 'article',
          ogImage: p.shareImage,
          robots: p.isPublic ? undefined : 'noindex, follow',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                headline: p.name,
                description: p.description,
                image: p.shareImage,
                url,
                mainEntityOfPage: url,
                isPartOf: site,
                publisher: { '@type': 'Organization', name: m.siteName, url: `${origin}/` },
                ...(p.sources?.length
                  ? {
                      citation: p.sources.map((s) => ({
                        '@type': 'CreativeWork',
                        name: s.title,
                        ...(s.publisher ? { publisher: s.publisher } : {}),
                        ...(s.year ? { datePublished: s.year } : {}),
                        ...(s.url ? { url: s.url } : {}),
                      })),
                    }
                  : {}),
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: m.siteName, item: `${origin}/` },
                  { '@type': 'ListItem', position: 2, name: p.name, item: url },
                ],
              },
            ],
          },
        },
        profileBody(p, m.siteName),
      ),
    )
  }

  write(
    path.join(dist, '404.html'),
    renderPage(
      template,
      {
        title: `Page not found — ${m.siteName}`,
        description: m.defaultDescription,
        ogType: 'website',
        ogImage: m.defaultShareImage,
        robots: 'noindex, follow',
      },
      '',
    ),
  )

  const { robots, sitemap } = generateSeoStaticFiles(env, root, {
    isBuild: true,
    fiberIds: publicProfiles.map((p) => p.id),
  })
  write(path.join(dist, 'sitemap.xml'), sitemap)
  write(path.join(dist, 'robots.txt'), robots)
  write(path.join(dist, 'llms.txt'), buildLlmsTxt(m, publicProfiles))

  return { publicProfiles: publicProfiles.length, unlistedProfiles: unlistedWritten }
}

/**
 * llms.txt (https://llmstxt.org): a plain-markdown map of the Atlas for AI assistants and
 * answer engines — what the site is, and one line per public profile with its URL.
 */
function buildLlmsTxt(m: PrerenderManifest, profiles: PrerenderProfile[]): string {
  const origin = m.origin.replace(/\/$/, '')
  const groups = new Map<string, PrerenderProfile[]>()
  for (const p of profiles) {
    const list = groups.get(p.category) ?? []
    list.push(p)
    groups.set(p.category, list)
  }
  const oneLine = (t: string) => t.replace(/\s+/g, ' ').trim()
  const sections = [...groups.entries()]
    .sort(([a], [b]) => (CATEGORY_PLURAL[a] ?? a).localeCompare(CATEGORY_PLURAL[b] ?? b))
    .map(([cat, list]) => {
      const lines = list
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => `- [${p.name}](${origin}/fiber/${encodeURIComponent(p.id)}): ${oneLine(p.description)}`)
      return `## ${CATEGORY_PLURAL[cat] ?? cat}\n\n${lines.join('\n')}`
    })
  return `# ${m.siteName}

> ${oneLine(m.defaultDescription)}

A public visual reference on natural plant and animal fibers, regenerated cellulose (rayons), textile techniques and natural dyes. Each profile covers origin, processing, fiber anatomy, properties, care, world names and, where available, cited sources. Designed, researched and built by sooflight.studio.

- [About the Atlas](${origin}/about)
- [Sitemap](${origin}/sitemap.xml)

${sections.join('\n\n')}
`
}

