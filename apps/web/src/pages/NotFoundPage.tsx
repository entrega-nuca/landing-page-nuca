import { PageLayout, PageHero } from '../components/PageLayout';
import { buttonClassName } from '../components/ui/buttonStyles';

export function NotFoundPage() {
  return (
    <PageLayout>
      <PageHero
        breadcrumb="Página não encontrada"
        eyebrow="Erro 404"
        title="Página não encontrada"
        intro={<p>O endereço que você acessou não existe ou foi movido.</p>}
        className="flex-1"
      >
        <a
          href="/"
          className={`${buttonClassName('header', 'mt-8 shadow-md hover:bg-nuca-secondary/90 hover:shadow-lg hover:shadow-nuca-secondary/35 hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm focus-visible:ring-offset-nuca-primary-dark')} no-underline`}
        >
          <span className="text-white font-inter text-base max-[428px]:text-[13px] font-semibold">
            Voltar para a página inicial
          </span>
        </a>
      </PageHero>
    </PageLayout>
  );
}
