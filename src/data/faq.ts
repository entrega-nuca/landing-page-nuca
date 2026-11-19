// Perguntas frequentes: exibidas na home (FaqSection) e publicadas como FAQPage (JSON-LD).
// Mantenha as respostas em texto simples: elas vão para os dados estruturados do Google.
export interface FaqItem {
  question: string;
  answer: string;
}

export const faqItems: FaqItem[] = [
  {
    question: 'O que é o Núcleo Campinas?',
    answer:
      'O Núcleo Campinas (NuCa) é a organização que representa, conecta e potencializa o Movimento Empresa Júnior na região de Campinas. Reunimos 47 Empresas Juniores de 11 cidades e 11 instituições de ensino superior, dando suporte às EJs e servindo de ponte entre elas, o mercado e as universidades.',
  },
  {
    question: 'O que é uma empresa júnior?',
    answer:
      'Uma empresa júnior é uma associação civil sem fins lucrativos, formada e gerida exclusivamente por estudantes de graduação, que realiza projetos e serviços para empresas e pessoas com a orientação de professores. A atividade é reconhecida pela Lei nº 13.267/2016.',
  },
  {
    question: 'Quais empresas juniores existem em Campinas e região?',
    answer:
      'A região de Campinas conta com 47 Empresas Juniores ligadas ao Núcleo Campinas, em 11 cidades, vindas de instituições como Unicamp, USP, UNESP, UFSCar, FACAMP, Mackenzie, IFSP e outras. Elas atuam em áreas como gestão, finanças, desenvolvimento de software, engenharia, arquitetura, química, saúde, meio ambiente e educação.',
  },
  {
    question: 'Como contratar uma empresa júnior em Campinas?',
    answer:
      'Basta entrar em contato com o Núcleo Campinas pelo formulário do site contando a sua necessidade. Nós indicamos a Empresa Júnior mais adequada para o seu projeto, e ela faz o diagnóstico e a proposta diretamente com você.',
  },
  {
    question: 'Quanto custa um projeto com uma empresa júnior?',
    answer:
      'O valor depende do escopo de cada projeto, mas, por serem organizações sem fins lucrativos formadas por estudantes, as Empresas Juniores costumam oferecer preços mais acessíveis que consultorias tradicionais, sem abrir mão da qualidade e da orientação de professores.',
  },
  {
    question: 'Minha empresa júnior pode fazer parte do Núcleo Campinas?',
    answer:
      'Sim. Se a sua Empresa Júnior é da região de Campinas, entre em contato pelo formulário do site e a nossa equipe explica como funciona o processo para fazer parte da rede do Núcleo Campinas.',
  },
];
