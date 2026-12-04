import type React from 'react';

const HEADER_OFFSET = 80;

/** Rola suavemente até uma seção da página atual, compensando o header fixo. */
export function scrollToSection(id: string): boolean {
  const element = document.getElementById(id);
  if (!element) return false;
  const top = element.getBoundingClientRect().top - document.body.getBoundingClientRect().top - HEADER_OFFSET;
  window.scrollTo({ top, behavior: 'smooth' });
  history.replaceState(null, '', `#${id}`);
  return true;
}

/**
 * onClick para links do tipo "/#secao": se a seção existe na página atual,
 * rola suavemente; caso contrário deixa o navegador seguir o href (vai para a home).
 * Assim os links continuam rastreáveis pelo Google (<a href>), sem perder o scroll suave.
 */
export function handleSectionLink(id: string, after?: () => void) {
  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (scrollToSection(id)) e.preventDefault();
    after?.();
  };
}

/** Link do logo: na home rola ao topo, em outras páginas navega para "/". */
export function handleHomeLink(e: React.MouseEvent<HTMLAnchorElement>) {
  if (window.location.pathname === '/') {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', '/');
  }
}
