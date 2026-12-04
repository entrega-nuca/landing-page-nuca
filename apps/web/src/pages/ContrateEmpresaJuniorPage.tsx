import { PageLayout, PageHero, ContentSection, InfoCard, TextLink } from '../components/PageLayout';
import { ContactSection } from '../components/ContactSection';
import { serviceCards } from '../data/services';
import { institutional, universities } from '../data/siteContent';
import { empresasJuniores } from '../data/empresasJuniores';

const steps = [
  {
    title: 'Conte sua necessidade',
    text: 'Preencha o formulário abaixo descrevendo o projeto ou o problema que você quer resolver.',
  },
  {
    title: 'Indicamos a EJ ideal',
    text: 'O Núcleo Campinas analisa o pedido e conecta você à Empresa Júnior com experiência na área.',
  },
  {
    title: 'Diagnóstico e proposta',
    text: 'A EJ conversa com você, entende o cenário e apresenta escopo, prazo e investimento.',
  },
  {
    title: 'Execução e entrega',
    text: 'Os estudantes executam o projeto com orientação de professores e entregam o resultado.',
  },
];

export function ContrateEmpresaJuniorPage() {
  return (
    <PageLayout>
      <PageHero
        breadcrumb="Contrate uma EJ"
        eyebrow="Para empresas e empreendedores"
        title="Contrate uma Empresa Júnior em Campinas"
        intro={
          <p>
            As Empresas Juniores de Campinas e região realizam projetos de qualidade, orientados por professores e
            com preços acessíveis. O Núcleo Campinas conecta você à EJ certa entre as {institutional.ejsCount} da nossa rede.
          </p>
        }
      >
        <a
          href="#contact"
          className="inline-flex items-center justify-center h-[52px] px-8 mt-8 rounded-xl bg-nuca-secondary text-white font-inter font-semibold text-base no-underline shadow-md hover:shadow-lg hover:shadow-nuca-secondary/35 transition-all duration-200"
        >
          Solicitar um projeto
        </a>
      </PageHero>

      <ContentSection title="Por que contratar uma Empresa Júnior?">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <InfoCard title="Custo acessível">
            Por serem organizações sem fins lucrativos, as EJs oferecem preços abaixo dos de consultorias tradicionais.
          </InfoCard>
          <InfoCard title="Qualidade acadêmica">
            Estudantes das melhores instituições da região, com orientação de professores em cada projeto.
          </InfoCard>
          <InfoCard title="Rede regional">
            {institutional.ejsCount} Empresas Juniores em {institutional.citiesCount} cidades: há uma EJ preparada para a sua demanda.
          </InfoCard>
        </div>
        <p className="mt-10">
          Quer entender melhor? Leia <TextLink href="/o-que-e-empresa-junior">o que é uma Empresa Júnior</TextLink>.
        </p>
      </ContentSection>

      <ContentSection title="Áreas de atuação das Empresas Juniores" tone="grey">
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 list-none p-0 m-0">
          {serviceCards.map((area) => (
            <li key={area.id}>
              <InfoCard title={area.label}>{area.description}</InfoCard>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection title="Como funciona a contratação">
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 list-none p-0 m-0">
          {steps.map((step, i) => (
            <li key={step.title}>
              <InfoCard title={step.title} accent={`0${i + 1}`}>
                {step.text}
              </InfoCard>
            </li>
          ))}
        </ol>
      </ContentSection>

      <ContentSection title="Instituições de ensino da nossa rede" tone="grey">
        <p className="mb-6">
          As Empresas Juniores do Núcleo Campinas reúnem estudantes de {institutional.institutionsCount} instituições de ensino
          superior da região:
        </p>
        <ul className="flex flex-wrap gap-3 list-none p-0 m-0">
          {universities.map((u) => (
            <li
              key={u.id}
              className="bg-white border border-nuca-primary/15 rounded-full px-4 py-2 text-base text-nuca-primary-dark"
            >
              <strong>{u.shortName}</strong> · {u.fullName}
            </li>
          ))}
        </ul>
        {/* Oculto enquanto o diretório de EJs estiver vazio (noindex) */}
        {empresasJuniores.length > 0 && (
          <p className="mt-8">
            Veja a página <TextLink href="/empresas-juniores">Empresas Juniores de Campinas e região</TextLink>.
          </p>
        )}
      </ContentSection>

      <ContactSection />
    </PageLayout>
  );
}
