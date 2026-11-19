// Áreas de atuação das Empresas Juniores (usadas na home e nas páginas de SEO).
// import.meta.glob gera as mesmas URLs no build do cliente e na pré-renderização (SSR)
const trilhaIcons = import.meta.glob<string>('../assets/icons/trilha/*', { eager: true, query: '?url', import: 'default' });
const areaImgs = import.meta.glob<string>('../assets/areas-atuacao-img/*', { eager: true, query: '?url', import: 'default' });
const getIconUrl = (name: string) => trilhaIcons[`../assets/icons/trilha/${name}`];
const getImgUrl = (name: string) => areaImgs[`../assets/areas-atuacao-img/${name}`];

export interface ServiceCardData {
  id: number;
  label: string;
  gradient: string;
  hoverImage: string;
  icon: string;
  ac: string;
  description: string;
}

export const serviceCards: ServiceCardData[] = [
  { 
    id: 1, 
    label: 'Agronomia', 
    gradient: 'from-[#134E5E] to-[#71B280]', 
    hoverImage: getImgUrl('img-agronomia.webp'), 
    icon: getIconUrl('agronomia.svg'), 
    ac: '#00B081',
    description: 'Soluções sustentáveis para manejo de solo, cultivo, fitossanidade, planejamento de safras e otimização geral da produção agrícola.'
  },
  { 
    id: 2, 
    label: 'Nutrição', 
    gradient: 'from-[#1D976C] to-[#93F9B9]', 
    hoverImage: getImgUrl('img-nutricao.webp'), 
    icon: getIconUrl('nutricao.svg'), 
    ac: '#36AFCE',
    description: 'Planejamento de cardápios institucionais, rotulagem nutricional, controle de qualidade de alimentos e desenvolvimento de novos produtos.'
  },
  { 
    id: 3, 
    label: 'Desenvolvimento', 
    gradient: 'from-[#093028] to-[#237A57]', 
    hoverImage: getImgUrl('img-desenvolvimento.webp'), 
    icon: getIconUrl('desenvolvimento.svg'), 
    ac: '#1D6FA9',
    description: 'Criação de websites modernos e otimizados para SEO, landing pages de alta conversão, aplicativos mobile e sistemas internos sob medida.'
  },
  { 
    id: 4, 
    label: 'Meio Ambiente', 
    gradient: 'from-[#1A2980] to-[#26D0CE]', 
    hoverImage: getImgUrl('img-meio-ambiente.webp'), 
    icon: getIconUrl('meio-ambiente.svg'), 
    ac: '#00908F',
    description: 'Estudos de impacto ambiental, planos de gestão de resíduos sólidos, assessoria para licenciamento e projetos voltados à sustentabilidade.'
  },
  { 
    id: 5, 
    label: 'Pesquisa e Desenvolvimento', 
    gradient: 'from-[#4B79A1] to-[#283E51]', 
    hoverImage: getImgUrl('img-pesquisa-desenvolvimento.webp'), 
    icon: getIconUrl('pesquisa-desenvolvimento.svg'), 
    ac: '#1F63A0',
    description: 'Pesquisa científica aplicada, testes e validação laboratorial, inovação tecnológica de processos e modelagem de novos experimentos.'
  },
  { 
    id: 6, 
    label: 'Educação', 
    gradient: 'from-[#2C3E50] to-[#3498DB]', 
    hoverImage: getImgUrl('img-educacao.webp'), 
    icon: getIconUrl('educacao.svg'), 
    ac: '#1F63A0',
    description: 'Desenvolvimento de projetos pedagógicos inovadores, treinamentos corporativos de equipes, cursos customizados e assessoria acadêmica.'
  },
  { 
    id: 7, 
    label: 'Eletrônica e controle', 
    gradient: 'from-[#373B44] to-[#4286f4]', 
    hoverImage: getImgUrl('img-eletronica.webp'), 
    icon: getIconUrl('eletronica-controle.svg'), 
    ac: '#1D6FA9',
    description: 'Prototipagem de placas de circuito, automação de sistemas residenciais ou industriais, integração de sensores e sistemas embarcados.'
  },
  { 
    id: 8, 
    label: 'Arquitetura e Urbanismo', 
    gradient: 'from-[#2980B9] to-[#6DD5FA]', 
    hoverImage: getImgUrl('img-arquitetura.webp'), 
    icon: getIconUrl('arquitetura-urbanismo.svg'), 
    ac: '#00B081',
    description: 'Projetos de arquitetura comercial e residencial, design de interiores funcional, planejamento urbano e modelagem tridimensional (BIM).'
  },
  { 
    id: 9, 
    label: 'Eventos e turismo', 
    gradient: 'from-[#4e54c8] to-[#8f94fb]', 
    hoverImage: getImgUrl('img-turismo.webp'), 
    icon: getIconUrl('eventos-turismo.svg'), 
    ac: '#36AFCE',
    description: 'Organização de feiras e congressos, planejamento de roteiros turísticos ecológicos ou históricos, e pesquisas de mercado regional.'
  },
  { 
    id: 10, 
    label: 'Finanças', 
    gradient: 'from-[#141E30] to-[#243B55]', 
    hoverImage: getImgUrl('img-fincancas.webp'), 
    icon: getIconUrl('financas.svg'), 
    ac: '#00908F',
    description: 'Planejamento e controle de fluxo de caixa, avaliação de empresas (valuation) e estudos aprofundados de viabilidade econômico-financeira.'
  },
  { 
    id: 11, 
    label: 'Gestão', 
    gradient: 'from-[#2c3e50] to-[#4ca1af]', 
    hoverImage: getImgUrl('img-gestao.webp'), 
    icon: getIconUrl('gestao.svg'), 
    ac: '#1F63A0',
    description: 'Otimização de processos administrativos, modelagem e planejamento estratégico de negócios, gestão de pessoas e estruturação organizacional interna.'
  },
  { 
    id: 12, 
    label: 'Química', 
    gradient: 'from-[#00d2ff] to-[#3a7bd5]', 
    hoverImage: getImgUrl('img-quimica.webp'), 
    icon: getIconUrl('quimica.svg'), 
    ac: '#00B081',
    description: 'Controle de qualidade de matéria-prima, análises químicas laboratoriais, otimização de formulações e tratamento técnico de efluentes.'
  },
  { 
    id: 13, 
    label: 'Saúde', 
    gradient: 'from-[#2193b0] to-[#6dd5ed]', 
    hoverImage: getImgUrl('img-saude.webp'), 
    icon: getIconUrl('saude.svg'), 
    ac: '#36AFCE',
    description: 'Apoio na gestão de saúde ocupacional, conformidade com normas de biossegurança, assessoria hospitalar e programas de bem-estar.'
  },
  { 
    id: 14, 
    label: 'Editoração', 
    gradient: 'from-[#1F1C2C] to-[#928DAB]', 
    hoverImage: getImgUrl('img-editoriacao.webp'), 
    icon: getIconUrl('editoriacao.svg'), 
    ac: '#1D6FA9',
    description: 'Design editorial e diagramação de e-books, livros impressos, revistas acadêmicas ou corporativas, além de revisão gramatical técnica.'
  }
];
