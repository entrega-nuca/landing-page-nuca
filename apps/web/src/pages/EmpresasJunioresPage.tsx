import { PageLayout, PageHero, ContentSection, InfoCard, CtaBanner, TextLink } from '../components/PageLayout';
import { serviceCards } from '../data/services';
import { institutional, universities } from '../data/siteContent';
import { empresasJuniores, type EmpresaJunior } from '../data/empresasJuniores';

function EjCard({ ej }: { ej: EmpresaJunior }) {
  return (
    <article className="bg-white border border-nuca-primary/10 rounded-[24px_0_24px_0] p-6 shadow-sm h-full flex flex-col">
      <h4 className="text-nuca-primary-dark font-rubik text-xl font-bold mb-1">{ej.name}</h4>
      <p className="text-sm text-nuca-text-dark-grey mb-3">{ej.city}, SP</p>
      {ej.description && <p className="text-base text-nuca-text-dark-grey leading-relaxed mb-4">{ej.description}</p>}
      {ej.areas.length > 0 && (
        <ul className="flex flex-wrap gap-2 list-none p-0 m-0 mb-4">
          {ej.areas.map((a) => (
            <li key={a} className="text-xs font-semibold text-nuca-teal bg-nuca-teal/10 rounded-full px-3 py-1">{a}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex gap-4 text-sm font-semibold">
        {ej.url && <a href={ej.url} target="_blank" rel="noopener" className="text-nuca-primary hover:text-nuca-secondary">Site</a>}
        {ej.instagram && <a href={ej.instagram} target="_blank" rel="noopener" className="text-nuca-primary hover:text-nuca-secondary">Instagram</a>}
      </div>
    </article>
  );
}

export function EmpresasJunioresPage() {
  const byUniversity = universities
    .map((u) => ({ university: u, ejs: empresasJuniores.filter((ej) => ej.universityId === u.slug) }))
    .filter((g) => g.ejs.length > 0);

  return (
    <PageLayout>
      <PageHero
        breadcrumb="Empresas Juniores"
        eyebrow="Diretório regional"
        title="Empresas Juniores de Campinas e Região"
        intro={
          <p>
            O Núcleo Campinas reúne <strong>{institutional.ejsCount} Empresas Juniores</strong> em <strong>{institutional.citiesCount} cidades</strong> e{' '}
            <strong>{institutional.institutionsCount} instituições de ensino superior</strong> da região de Campinas. Elas atuam em{' '}
            {serviceCards.length} áreas, de gestão e finanças a engenharia, saúde e arquitetura.
          </p>
        }
      >
        <div className="grid grid-cols-3 gap-4 mt-10 max-w-[560px]">
          {[
            { value: String(institutional.ejsCount), label: 'Empresas Juniores' },
            { value: String(institutional.citiesCount), label: 'Cidades' },
            { value: String(institutional.institutionsCount), label: 'Instituições' },
          ].map((s) => (
            <div key={s.label} className="bg-white/10 border border-white/15 rounded-[16px_0_16px_0] px-4 py-4 text-center">
              <span className="block text-white font-rubik text-3xl font-bold">{s.value}</span>
              <span className="block text-white/80 text-xs sm:text-sm mt-1">{s.label}</span>
            </div>
          ))}
        </div>
      </PageHero>

      {byUniversity.length > 0 ? (
        <ContentSection title="Conheça as Empresas Juniores da região">
          <div className="flex flex-col gap-14">
            {byUniversity.map(({ university, ejs }) => (
              <div key={university.id}>
                <h3 className="text-nuca-primary-dark font-rubik text-2xl font-bold mb-6">
                  Empresas Juniores da {university.shortName}{' '}
                  <span className="text-nuca-text-dark-grey font-normal text-lg">({university.fullName})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {ejs.map((ej) => (
                    <EjCard key={ej.name} ej={ej} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ContentSection>
      ) : (
        <ContentSection title="Encontre a Empresa Júnior certa para você">
          <p>
            Cada Empresa Júnior é especializada em uma ou mais áreas, de acordo com os cursos dos seus membros. Em vez
            de procurar uma por uma, fale com o Núcleo Campinas: nós conhecemos todas as EJs da região e indicamos a mais
            adequada para o seu projeto. Saiba{' '}
            <TextLink href="/contrate-uma-empresa-junior">como contratar uma Empresa Júnior</TextLink>.
          </p>
        </ContentSection>
      )}

      <ContentSection title="Instituições de ensino com Empresas Juniores na região" tone="grey">
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0 m-0">
          {universities.map((u) => (
            <li key={u.id} className="bg-white border border-nuca-primary/10 rounded-[16px_0_16px_0] px-5 py-4 flex items-center gap-4">
              <img src={u.logoUrl} alt="" loading="lazy" decoding="async" className="h-10 w-14 object-contain shrink-0" />
              <span className="text-base leading-snug">
                <strong className="text-nuca-primary-dark block">{u.shortName}</strong>
                <span className="text-nuca-text-dark-grey text-sm">{u.fullName}</span>
              </span>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection title="Áreas de atuação das Empresas Juniores de Campinas">
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 list-none p-0 m-0">
          {serviceCards.map((area) => (
            <li key={area.id}>
              <InfoCard title={area.label}>{area.description}</InfoCard>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection title="Sua Empresa Júnior quer fazer parte do Núcleo Campinas?" tone="grey">
        <p>
          Se a sua EJ é da região de Campinas, faça parte da nossa rede: suporte jurídico e contábil para a
          regularização e o Selo EJ, networking com mais de 1.000 empresários juniores e representatividade junto às
          universidades, ao mercado e ao poder público. Entre em{' '}
          <TextLink href="/#contact">contato com o Núcleo Campinas</TextLink>. Ainda não sabe bem como funciona? Leia{' '}
          <TextLink href="/o-que-e-empresa-junior">o que é uma Empresa Júnior</TextLink>.
        </p>
      </ContentSection>

      <CtaBanner
        title="Precisa de um projeto?"
        text="O Núcleo Campinas indica a Empresa Júnior ideal para a sua demanda."
        href="/contrate-uma-empresa-junior#contact"
        label="Contratar uma Empresa Júnior"
      />
    </PageLayout>
  );
}
