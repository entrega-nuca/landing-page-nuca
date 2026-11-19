import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { normalizePath } from './seo/routes'

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <App path={normalizePath(window.location.pathname)} />
  </StrictMode>
)

// Em produção o HTML já vem pré-renderizado (scripts/prerender.mjs): apenas hidrata.
// Em desenvolvimento o #root está vazio: renderiza normalmente.
if (container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
