// Runs after `vite build`. GitHub Pages has no rewrite rules, so for every route in
// src/routes.js write dist/<slug>.html (Pages serves /bel from bel.html with a 200),
// each with its own <title>, description and Open Graph tags baked in for link previews.
// dist/404.html is served for unknown URLs; the app then shows its NotFound page.
//
// Share image: drop public/og-image.png (or .jpg), ideally 1200×630, and rebuild.

import fs from 'node:fs'
import path from 'node:path'
import { ROUTES, NOT_FOUND, SITE_URL, SITE_NAME } from '../src/routes.js'

const DIST = 'dist'
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
const ogImage = ['og-image.png', 'og-image.jpg'].find(f => fs.existsSync(path.join(DIST, f)))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function render({ title, description, url, noindex }) {
  const tags = [
    `<meta name="description" content="${esc(description)}" />`,
    noindex && `<meta name="robots" content="noindex" />`,
    url && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    url && `<meta property="og:url" content="${url}" />`,
    ogImage && `<meta property="og:image" content="${SITE_URL}/${ogImage}" />`,
    `<meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}" />`,
  ].filter(Boolean).join('\n')

  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, tags)
  if (!html.includes(tags)) throw new Error('prerender-routes: no <meta name="description"> in dist/index.html')
  return html
}

for (const { path: route, title, description } of Object.values(ROUTES)) {
  const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`
  const url = SITE_URL + (route === '/' ? '/' : route)
  fs.writeFileSync(path.join(DIST, file), render({ title, description, url }))
  console.log(`  ${route.padEnd(12)} → dist/${file}`)
}
fs.writeFileSync(path.join(DIST, '404.html'), render({ ...NOT_FOUND, noindex: true }))
console.log(`  (unknown)    → dist/404.html`)
if (!ogImage) console.log('  note: no public/og-image.png — link previews will have no image')
