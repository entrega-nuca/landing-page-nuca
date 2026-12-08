import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';

export const PageLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative w-full min-h-screen flex flex-col bg-white font-rubik antialiased selection:bg-nuca-secondary selection:text-white">
    <Header />
    <main className="flex-1 flex flex-col">{children}</main>
    <Footer />
  </div>
);

interface PageHeroProps {
  breadcrumb: string;
  eyebrow: string;
  title: string;
  intro: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/** Topo padrão das páginas internas: breadcrumb visível + h1 único + introdução. */
export const PageHero: React.FC<PageHeroProps> = ({ breadcrumb, eyebrow, title, intro, className = '', children }) => (
  <section className={`relative w-full bg-gradient-to-b from-nuca-primary to-nuca-primary-dark pt-[120px] pb-16 md:pb-24 px-6 sm:px-12 md:px-24 overflow-hidden ${className}`.trim()}>
    <div className="relative z-10 max-w-[1100px] mx-auto">
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex items-center gap-1.5 text-sm text-white/70 list-none p-0 m-0">
          <li>
            <a href="/" className="hover:text-white transition-colors no-underline text-white/70">Início</a>
          </li>
          <li aria-hidden="true"><ChevronRight size={14} /></li>
          <li aria-current="page" className="text-white font-semibold">{breadcrumb}</li>
        </ol>
      </nav>
      <p className="text-nuca-secondary font-inter text-sm sm:text-base font-semibold uppercase tracking-[0.12em] mb-4">
        {eyebrow}
      </p>
      <h1 className="text-white font-rubik text-4xl sm:text-5xl md:text-[56px] font-bold leading-tight tracking-tight max-w-[860px]">
        {title}
      </h1>
      <div className="text-white/90 font-rubik text-lg sm:text-xl font-normal mt-6 max-w-[760px] leading-relaxed">
        {intro}
      </div>
      {children}
    </div>
  </section>
);

/** Bloco de conteúdo com título h2. */
export const ContentSection: React.FC<{
  id?: string;
  title: string;
  eyebrow?: string;
  tone?: 'white' | 'grey';
  children: React.ReactNode;
}> = ({ id, title, eyebrow, tone = 'white', children }) => (
  <section id={id} className={`w-full py-16 md:py-24 px-6 sm:px-12 md:px-24 ${tone === 'grey' ? 'bg-nuca-bg-grey' : 'bg-white'}`}>
    <div className="max-w-[1100px] mx-auto">
      {eyebrow && (
        <span className="text-nuca-secondary text-sm font-bold uppercase tracking-widest block mb-3">{eyebrow}</span>
      )}
      <h2 className="text-nuca-primary-dark font-rubik text-3xl sm:text-4xl font-bold leading-tight mb-8">{title}</h2>
      <div className="text-nuca-text-dark-grey font-rubik text-lg leading-relaxed">{children}</div>
    </div>
  </section>
);

/** Cartão simples (título h3 + texto). */
export const InfoCard: React.FC<{ title: string; children: React.ReactNode; accent?: string }> = ({ title, children, accent }) => (
  <div className="bg-white border border-nuca-primary/10 rounded-[24px_0_24px_0] p-6 md:p-8 shadow-sm h-full">
    {accent && <span className="text-nuca-secondary font-rubik text-3xl font-bold block mb-3">{accent}</span>}
    <h3 className="text-nuca-primary-dark font-rubik text-xl font-bold mb-3">{title}</h3>
    <div className="text-nuca-text-dark-grey text-base leading-relaxed">{children}</div>
  </div>
);

/** Chamada para ação no fim das páginas. */
export const CtaBanner: React.FC<{ title: string; text: string; href: string; label: string }> = ({ title, text, href, label }) => (
  <section className="w-full bg-nuca-teal py-16 md:py-20 px-6 sm:px-12">
    <div className="max-w-[900px] mx-auto text-center">
      <h2 className="text-white font-rubik text-3xl sm:text-4xl font-bold leading-tight mb-4">{title}</h2>
      <p className="text-white/90 text-lg sm:text-xl leading-relaxed mb-8">{text}</p>
      <a
        href={href}
        className="inline-flex items-center justify-center h-[52px] px-8 rounded-xl bg-white text-nuca-primary-dark font-inter font-semibold text-base no-underline shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
      >
        {label}
      </a>
    </div>
  </section>
);

/** Link interno estilizado dentro de texto corrido. */
export const TextLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} className="text-nuca-primary font-semibold underline decoration-nuca-secondary/50 underline-offset-4 hover:text-nuca-secondary">
    {children}
  </a>
);
