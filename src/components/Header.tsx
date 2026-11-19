import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { buttonClassName } from './ui/buttonStyles';
import logoNuca from '../assets/icons/logo-nuca.svg';
import { handleHomeLink, handleSectionLink } from '../lib/navigation';
import { empresasJuniores } from '../data/empresasJuniores';

// Links de navegação. "section" = âncora na home; "page" = página própria (SEO).
const navItems: { label: string; href: string; section?: string; desktopFrom?: 'lg' }[] = [
  { label: 'Sobre nós', href: '/#about', section: 'about' },
  { label: 'Serviços', href: '/#services', section: 'services' },
  // Oculto enquanto o diretório de EJs estiver vazio (noindex)
  ...(empresasJuniores.length > 0 ? [{ label: 'Empresas Juniores', href: '/empresas-juniores', desktopFrom: 'lg' as const }] : []),
  { label: 'Contrate uma EJ', href: '/contrate-uma-empresa-junior', desktopFrom: 'lg' },
  { label: 'Parceiros', href: '/#parceiros', section: 'parceiros' },
];

const desktopLinkClass =
  'text-[#FFF9F9] font-rubik text-base font-semibold hover:text-nuca-secondary focus:text-nuca-secondary outline-none focus-visible:ring-2 focus-visible:ring-nuca-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-nuca-primary-dark rounded px-2 py-1 transition-all duration-200 cursor-pointer whitespace-nowrap no-underline';

const mobileLinkClass =
  'text-[#FFF9F9] font-rubik text-lg font-semibold text-left py-2 hover:text-nuca-secondary focus:text-nuca-secondary transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-nuca-secondary rounded px-2 no-underline';

export const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScrollEvent = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScrollEvent);
    return () => window.removeEventListener('scroll', handleScrollEvent);
  }, []);

  const closeMenu = () => setIsOpen(false);

  const linkProps = (item: (typeof navItems)[number]) =>
    item.section
      ? { href: item.href, onClick: handleSectionLink(item.section, closeMenu) }
      : { href: item.href, onClick: closeMenu };

  return (
    <>
      <header 
        className={`w-full h-[80px] fixed top-0 left-0 flex items-center justify-between px-6 md:px-12 lg:px-24 transition-all duration-300 z-50 ${
          scrolled 
            ? 'bg-nuca-primary-dark/90 backdrop-blur-md border-b border-white/10 shadow-lg' 
            : 'bg-nuca-primary-dark border-b border-transparent shadow-md'
        }`}
      >
        {/* Logo */}
        <a href="/" onClick={handleHomeLink} aria-label="Núcleo Campinas - página inicial" className="shrink-0">
          <img
            src={logoNuca}
            alt="Núcleo Campinas"
            className="w-[150px] sm:w-[185px] h-[58px] sm:h-[72px] shrink-0 object-contain cursor-pointer transition-transform duration-200 hover:scale-[1.02]"
          />
        </a>

        {/* Desktop Navigation */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-6 lg:gap-8 xl:gap-12">
          {navItems.map((item) => (
            <a
              key={item.href}
              {...linkProps(item)}
              className={`${desktopLinkClass} ${item.desktopFrom === 'lg' ? 'hidden lg:inline-block' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* CTA Button - Desktop */}
        <div className="hidden md:block">
          <a
            href="/#contact"
            onClick={handleSectionLink('contact', closeMenu)}
            className={`${buttonClassName('header')} no-underline`}
          >
            <span className="text-white font-inter text-base font-semibold">
              Contate-nos
            </span>
          </a>
        </div>

        {/* Mobile Action Controls */}
        <div className="flex md:hidden items-center gap-4">
          <a
            href="/#contact"
            onClick={handleSectionLink('contact', closeMenu)}
            className={`${buttonClassName('header', 'h-[36px] px-3.5 rounded-lg text-xs')} no-underline`}
          >
            <span className="text-white font-inter text-[13px] font-semibold">
              Contato
            </span>
          </a>
          
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Fechar Menu" : "Abrir Menu"}
            className="text-[#FFF9F9] hover:text-nuca-secondary focus-visible:ring-2 focus-visible:ring-nuca-secondary rounded p-1.5 transition-all duration-200 cursor-pointer bg-transparent border-none outline-none animate-none"
          >
            {isOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.nav
            aria-label="Navegação principal (mobile)"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed top-[80px] left-0 w-full bg-nuca-primary-dark/95 backdrop-blur-lg border-b border-white/10 shadow-2xl z-40 md:hidden flex flex-col px-6 py-8 gap-6"
          >
            {navItems.map((item) => (
              <a key={item.href} {...linkProps(item)} className={mobileLinkClass}>
                {item.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
};
