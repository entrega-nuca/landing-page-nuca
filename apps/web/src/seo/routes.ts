import { faqItems, institutional, lastModifiedDate } from '../data/siteContent';
import { empresasJuniores } from '../data/empresasJuniores';

export const SITE_URL = 'https://nucleocampinas.org';

export type RoutePath =
  | '/'
  | '/empresas-juniores'
  | '/o-que-e-empresa-junior'
  | '/contrate-uma-empresa-junior'
  | '/404';

export interface RouteMeta {
  path: RoutePath;
  title: string;
  description: string;
  /** Nome curto usado no breadcrumb e nos links internos */
  name: string;
  /** Data da última modificação real do conteúdo (YYYY-MM-DD) para o sitemap */
  lastmod?: string;
  /** Rotas fora do sitemap e com noindex (ex.: 404 ou diretório vazio) */
  noindex?: boolean;
}

export const routes: RouteMeta[] = [
  {
    path: '/',
    name: 'Início',
    lastmod: lastModifiedDate,
    title: 'Núcleo Campinas | Empresas Juniores de Campinas e Região',
    description: `O Núcleo Campinas (NuCa) representa, conecta e apoia as Empresas Juniores de Campinas e região: ${institutional.ejsCount} EJs, ${institutional.citiesCount} cidades e ${institutional.institutionsCount} instituições de ensino superior.`,
  },
  {
    path: '/empresas-juniores',
    name: 'Empresas Juniores',
    lastmod: lastModifiedDate,
    title: 'Empresas Juniores de Campinas e Região | Núcleo Campinas',
    description: `Conheça as Empresas Juniores de Campinas e região: ${institutional.ejsCount} EJs de ${institutional.institutionsCount} instituições de ensino atuando em ${institutional.citiesCount} cidades. Encontre a EJ certa para o seu projeto.`,
    noindex: empresasJuniores.length === 0,
  },
  {
    path: '/o-que-e-empresa-junior',
    name: 'O que é Empresa Júnior',
    lastmod: lastModifiedDate,
    title: 'O que é uma Empresa Júnior? Como funciona | Núcleo Campinas',
    description:
      'Entenda o que é uma empresa júnior, como funciona, o que diz a Lei 13.267/2016 e como o Movimento Empresa Júnior se organiza em Campinas e no Brasil.',
  },
  {
    path: '/contrate-uma-empresa-junior',
    name: 'Contrate uma EJ',
    lastmod: lastModifiedDate,
    title: 'Contrate uma Empresa Júnior em Campinas | Núcleo Campinas',
    description:
      'Precisa de um projeto de gestão, finanças, software, engenharia ou arquitetura? Contrate uma Empresa Júnior em Campinas com preço acessível. O Núcleo Campinas indica a EJ ideal.',
  },
  {
    path: '/404',
    name: 'Página não encontrada',
    title: 'Página não encontrada | Núcleo Campinas',
    description: 'A página que você procura não existe. Volte para o site do Núcleo Campinas.',
    noindex: true,
  },
];

export const indexableRoutes = routes.filter((r) => !r.noindex);

export function normalizePath(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (routes.find((r) => r.path === clean && r.path !== '/404')?.path ?? '/404') as RoutePath;
}

export function getRoute(path: RoutePath): RouteMeta {
  return routes.find((r) => r.path === path)!;
}

export const absoluteUrl = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function globalOrganizationJsonLd(): object {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'NGO'],
        '@id': `${SITE_URL}/#organization`,
        name: 'Núcleo Campinas',
        alternateName: [
          'NuCa',
          'Núcleo das Empresas Juniores de Campinas',
          'Núcleo Campinas de Empresas Juniores',
        ],
        description: `Organização que representa, conecta e potencializa o Movimento Empresa Júnior (MEJ) na região de Campinas, reunindo ${institutional.ejsCount} Empresas Juniores de ${institutional.citiesCount} cidades e ${institutional.institutionsCount} instituições de ensino.`,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/icon-512.png`,
        image: `${SITE_URL}/og-image.jpg`,
        email: institutional.contactEmail,
        slogan: 'Líderes que transformam o Brasil',
        knowsAbout: [
          'Empresa Júnior',
          'Movimento Empresa Júnior',
          'Empreendedorismo universitário',
          'Consultoria universitária',
        ],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Campinas',
          addressRegion: 'SP',
          addressCountry: 'BR',
        },
        areaServed: [
          { '@type': 'City', name: 'Campinas' },
          { '@type': 'AdministrativeArea', name: 'Região Metropolitana de Campinas' },
        ],
        memberOf: [
          { '@type': 'Organization', name: 'Brasil Júnior', url: 'https://brasiljunior.org.br/' },
          { '@type': 'Organization', name: 'FEJESP', url: 'https://fejesp.org.br/' },
        ],
        sameAs: [
          'https://www.instagram.com/nucleocampinas/',
          'https://www.linkedin.com/company/n%C3%BAcleo-das-empresas-juniores-de-campinas/',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Núcleo Campinas',
        inLanguage: 'pt-BR',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };
}

// JSON-LD específico de cada rota + grafo Organization global alimentado pelo snapshot.
function routeJsonLd(route: RouteMeta): object[] {
  const url = absoluteUrl(route.path);
  const org = { '@id': `${SITE_URL}/#organization` };
  const globalGraph = globalOrganizationJsonLd();

  if (route.path === '/') {
    return [
      globalGraph,
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      },
    ];
  }

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: route.name, item: url },
    ],
  };

  const page = {
    '@context': 'https://schema.org',
    '@type': route.path === '/o-que-e-empresa-junior' ? 'Article' : 'WebPage',
    ...(route.path === '/o-que-e-empresa-junior'
      ? {
          headline: 'O que é uma Empresa Júnior?',
          author: org,
          publisher: org,
          image: `${SITE_URL}/og-image.jpg`,
          datePublished: '2026-11-18',
          dateModified: lastModifiedDate,
        }
      : { name: route.title, about: org }),
    url,
    description: route.description,
    inLanguage: 'pt-BR',
    isPartOf: { '@id': `${SITE_URL}/#website` },
  };

  return [globalGraph, breadcrumb, page];
}

/** Tags <head> específicas da rota, injetadas na pré-renderização. */
export function renderHead(path: RoutePath, extra = ''): string {
  const route = getRoute(path);
  const url = absoluteUrl(route.path);
  const t = escapeAttr(route.title);
  const d = escapeAttr(route.description);
  const ogType = route.path === '/o-que-e-empresa-junior' ? 'article' : 'website';
  const tags = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    route.noindex
      ? `<meta name="robots" content="noindex, follow" />`
      : `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    route.noindex ? '' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${ogType}" />`,
    route.noindex ? '' : `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    ...(route.noindex ? [] : routeJsonLd(route)).map(
      (obj) =>
        `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`,
    ),
    extra,
  ];
  return tags.filter(Boolean).join('\n    ');
}
