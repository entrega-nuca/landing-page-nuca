import { useEffect, type ComponentType } from 'react';
import { getRoute, type RoutePath } from './seo/routes';
import { HomePage } from './pages/HomePage';
import { EmpresasJunioresPage } from './pages/EmpresasJunioresPage';
import { OQueEEmpresaJuniorPage } from './pages/OQueEEmpresaJuniorPage';
import { ContrateEmpresaJuniorPage } from './pages/ContrateEmpresaJuniorPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Roteamento simples por caminho: cada página é pré-renderizada em seu próprio
// HTML (scripts/prerender.mjs) e a navegação entre páginas usa <a href> normais.
const pages: Record<RoutePath, ComponentType> = {
  '/': HomePage,
  '/empresas-juniores': EmpresasJunioresPage,
  '/o-que-e-empresa-junior': OQueEEmpresaJuniorPage,
  '/contrate-uma-empresa-junior': ContrateEmpresaJuniorPage,
  '/404': NotFoundPage,
};

function App({ path }: { path: RoutePath }) {
  // Em desenvolvimento o <head> não é pré-renderizado: ajusta ao menos o título.
  useEffect(() => {
    if (import.meta.env.DEV) document.title = getRoute(path).title;
  }, [path]);

  const Page = pages[path];
  return <Page />;
}

export default App;
