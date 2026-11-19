// Pré-renderização: gera um HTML estático por rota a partir de dist/index.html.
// Assim o Google recebe cada página com todo o texto e as meta tags certas,
// sem depender de JavaScript. Também gera o sitemap.xml e o 404.html.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')

const { render, allRoutes, renderSitemap } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)

const template = readFileSync(path.join(dist, 'index.html'), 'utf-8')
for (const marker of ['<!--app-html-->', '<!--app-head-->']) {
  if (!template.includes(marker)) throw new Error(`Marcador ${marker} não encontrado em dist/index.html`)
}

for (const route of allRoutes) {
  const { html, head } = render(route.path)
  const page = template.replace('<!--app-head-->', head).replace('<!--app-html-->', html)

  // "/" -> dist/index.html | "/404" -> dist/404.html | "/x" -> dist/x/index.html
  const file =
    route.path === '/'
      ? path.join(dist, 'index.html')
      : route.path === '/404'
        ? path.join(dist, '404.html')
        : path.join(dist, route.path.slice(1), 'index.html')

  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, page)
  console.log(`✓ ${route.path.padEnd(32)} → ${path.relative(root, file)} (${(page.length / 1024).toFixed(1)} KB)`)
}

writeFileSync(path.join(dist, 'sitemap.xml'), renderSitemap())
console.log('✓ dist/sitemap.xml')

rmSync(ssrDir, { recursive: true, force: true })
