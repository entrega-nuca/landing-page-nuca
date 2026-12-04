import { HeroSection } from '../components/HeroSection';
import { AboutSection } from '../components/AboutSection';
import { ServicesSection } from '../components/ServicesSection';
import { PartnersSection } from '../components/PartnersSection';
import { UniversitiesSection } from '../components/UniversitiesSection';
import { FaqSection } from '../components/FaqSection';
import { ContactSection } from '../components/ContactSection';
import { PageLayout } from '../components/PageLayout';

export function HomePage() {
  return (
    <PageLayout>
      {/* Seção 1: Hero */}
      <HeroSection />

      {/* Seção 2: Quem somos & Onde estamos */}
      <AboutSection />

      {/* Seção 3: Serviços e Áreas de atuação */}
      <ServicesSection />

      {/* Seção 4: Parceiros (MEJ & Empresas) */}
      <PartnersSection />

      {/* Seção de Universidades Parceiras */}
      <UniversitiesSection />

      {/* Perguntas frequentes (SEO: FAQPage) */}
      <FaqSection />

      {/* Seção 5: Entre em contato */}
      <ContactSection />
    </PageLayout>
  );
}
