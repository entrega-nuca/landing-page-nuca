import { PageLayout, PageHero, TextLink } from '../components/PageLayout';
import { empresasJuniores } from '../data/empresasJuniores';

export function NotFoundPage() {
  return (
    <PageLayout>
      <PageHero
        breadcrumb="Página não encontrada"
        eyebrow="Erro 404"
        title="Página não encontrada"
        intro={<p>O endereço que você acessou não existe ou foi movido.</p>}
      />
      <section className="w-full py-16 px-6 sm:px-12 md:px-24 bg-white">
        <ul className="max-w-[1100px] mx-auto flex flex-col gap-3 text-lg list-none p-0">
          <li><TextLink href="/">Voltar para a página inicial</TextLink></li>
          {/* Oculto enquanto o diretório de EJs estiver vazio (noindex) */}
          {empresasJuniores.length > 0 && (
            <li><TextLink href="/empresas-juniores">Empresas Juniores de Campinas e região</TextLink></li>
          )}
          <li><TextLink href="/contrate-uma-empresa-junior">Contrate uma Empresa Júnior</TextLink></li>
        </ul>
      </section>
    </PageLayout>
  );
}
