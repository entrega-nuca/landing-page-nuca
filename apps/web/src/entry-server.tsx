import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { renderHead, routes, indexableRoutes, absoluteUrl, type RoutePath } from './seo/routes'
import heroImg1 from './assets/sec1-carrousel/image1.webp'

// Usado apenas no build (scripts/prerender.mjs) para gerar o HTML estático de cada rota,
// garantindo que buscadores e redes sociais vejam o conteúdo sem executar JS.
export function render(path: RoutePath): { html: string; head: string } {
  const html = renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  )
  // Pré-carrega a primeira imagem do Hero (elemento LCP da home)
  const extra = path === '/' ? `<link rel="preload" as="image" href="${heroImg1}" fetchpriority="high" />` : ''
  return { html, head: renderHead(path, extra) }
}

export const allRoutes = routes.map((r) => ({ path: r.path, noindex: !!r.noindex }))

export function renderSitemap(): string {
  const urls = indexableRoutes
    .map(
      (r) =>
        `  <url>\n    <loc>${absoluteUrl(r.path)}</loc>${r.lastmod ? `\n    <lastmod>${r.lastmod}</lastmod>` : ''}\n  </url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
