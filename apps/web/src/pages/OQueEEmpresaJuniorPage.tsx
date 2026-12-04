import { PageLayout, PageHero, ContentSection, InfoCard, CtaBanner, TextLink } from '../components/PageLayout';
import { empresasJuniores } from '../data/empresasJuniores';
import { institutional } from '../data/siteContent';

const mejLevels = [
  {
    name: 'Brasil Júnior',
    text: 'A Confederação Brasileira de Empresas Juniores representa o movimento em todo o país e define as diretrizes nacionais.',
  },
  {
    name: 'FEJESP',
    text: 'A Federação das Empresas Juniores do Estado de São Paulo articula e representa as EJs paulistas.',
  },
  {
    name: 'Núcleo Campinas',
    text: `Conecta e apoia as Empresas Juniores da região de Campinas: ${institutional.ejsCount} EJs, em ${institutional.citiesCount} cidades e ${institutional.institutionsCount} instituições de ensino.`,
  },
  {
    name: 'Empresas Juniores',
    text: 'As EJs, formadas por estudantes, executam os projetos para empresas e pessoas da região.',
  },
];

export function OQueEEmpresaJuniorPage() {
  return (
    <PageLayout>
      <PageHero
        breadcrumb="O que é Empresa Júnior"
        eyebrow="Movimento Empresa Júnior"
        title="O que é uma Empresa Júnior?"
        intro={
          <p>
            Uma <strong>empresa júnior (EJ)</strong> é uma associação civil sem fins lucrativos, formada e gerida
            exclusivamente por estudantes de graduação, que realiza projetos e serviços reais para empresas, empreendedores
            e a sociedade, com a orientação de professores da instituição de ensino.
          </p>
        }
      />

      <ContentSection title="Como funciona uma empresa júnior">
        <div className="flex flex-col gap-5">
          <p>
            Os próprios estudantes cuidam de tudo: da prospecção de clientes à entrega do projeto, passando pela gestão
            financeira, pelo marketing e pela gestão de pessoas. Na prática, a EJ funciona como uma empresa de verdade,
            só que dentro do ambiente universitário.
          </p>
          <p>
            Cada projeto é acompanhado por professores, que garantem a qualidade técnica. Como a empresa júnior não tem
            fins lucrativos, o resultado financeiro é reinvestido na própria EJ e na formação dos seus membros, o que
            também permite oferecer <strong>preços mais acessíveis</strong> que os de consultorias tradicionais.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          <InfoCard title="Feita por estudantes">
            Universitários de graduação lideram e executam todos os projetos, aplicando o que aprendem em sala de aula.
          </InfoCard>
          <InfoCard title="Orientada por professores">
            Docentes da instituição de ensino acompanham os projetos e dão o suporte técnico necessário.
          </InfoCard>
          <InfoCard title="Sem fins lucrativos">
            O resultado é reinvestido na formação dos membros e na própria empresa júnior.
          </InfoCard>
        </div>
      </ContentSection>

      <ContentSection title="O que diz a lei sobre empresas juniores" tone="grey">
        <div className="flex flex-col gap-5">
          <p>
            A <strong>Lei nº 13.267, de 6 de abril de 2016</strong>, disciplina a criação e a organização das empresas
            juniores no Brasil. Ela define a EJ como uma associação civil gerida por estudantes de cursos de graduação,
            vinculada a uma instituição de ensino superior, com o propósito de realizar projetos e serviços que
            contribuam para o desenvolvimento acadêmico e profissional dos seus membros.
          </p>
          <p>
            Isso dá segurança para quem contrata: a empresa júnior é uma organização formal, com CNPJ, estatuto e
            regras próprias de funcionamento.
          </p>
        </div>
      </ContentSection>

      <ContentSection title="Como o Movimento Empresa Júnior se organiza">
        <p className="mb-10">
          O <strong>Movimento Empresa Júnior (MEJ)</strong> reúne as empresas juniores do Brasil em uma rede organizada
          em níveis. Na região de Campinas, o elo regional é o <TextLink href="/">Núcleo Campinas</TextLink>.
        </p>
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 list-none p-0 m-0">
          {mejLevels.map((level, i) => (
            <li key={level.name}>
              <InfoCard title={level.name} accent={`0${i + 1}`}>
                {level.text}
              </InfoCard>
            </li>
          ))}
        </ol>
      </ContentSection>

      <ContentSection title="Por que contratar uma empresa júnior?" tone="grey">
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-6 list-none p-0 m-0">
          <li>
            <InfoCard title="Preço acessível">
              Por não ter fins lucrativos, a EJ oferece projetos com custo menor que o de consultorias tradicionais.
            </InfoCard>
          </li>
          <li>
            <InfoCard title="Conhecimento atualizado">
              Os estudantes trazem o que há de mais recente na universidade, com o apoio de professores.
            </InfoCard>
          </li>
          <li>
            <InfoCard title="Muitas áreas de atuação">
              Gestão, finanças, software, engenharia, arquitetura, química, saúde, meio ambiente, educação e outras.
            </InfoCard>
          </li>
          <li>
            <InfoCard title="Impacto social">
              Ao contratar uma EJ, você ajuda a formar os novos líderes e empreendedores do país.
            </InfoCard>
          </li>
        </ul>
        <p className="mt-10">
          Veja como funciona na prática em <TextLink href="/contrate-uma-empresa-junior">Contrate uma Empresa Júnior</TextLink>
          {/* Oculto enquanto o diretório de EJs estiver vazio (noindex) */}
          {empresasJuniores.length > 0 && (
            <>
              {' '}ou conheça as <TextLink href="/empresas-juniores">Empresas Juniores de Campinas e região</TextLink>
            </>
          )}
          .
        </p>
      </ContentSection>

      <ContentSection title="Por que participar de uma empresa júnior?">
        <p>
          Para o estudante, a empresa júnior é uma das experiências mais completas da graduação: ele lidera projetos
          reais, assume responsabilidades de gestão, desenvolve habilidades comportamentais e constrói uma rede de
          contatos com empresas e outros universitários. Na região de Campinas, são {institutional.ejsCount} Empresas Juniores em {institutional.institutionsCount}{' '}
          instituições de ensino. Procure a EJ do seu curso!
        </p>
      </ContentSection>

      <CtaBanner
        title="Quer um projeto com uma Empresa Júnior?"
        text="Conte para o Núcleo Campinas o que você precisa e nós indicamos a EJ ideal para o seu projeto."
        href="/contrate-uma-empresa-junior#contact"
        label="Falar com o Núcleo Campinas"
      />
    </PageLayout>
  );
}
