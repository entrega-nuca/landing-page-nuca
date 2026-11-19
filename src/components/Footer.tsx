import React from 'react';
import { Mail, MapPin } from 'lucide-react';
import instagramIcon from '../assets/footer-icons/instagram.webp';
// import whatsappIcon from '../assets/footer-icons/whatsapp.webp';
import linkedinIcon from '../assets/footer-icons/linkedin.webp';
import { handleSectionLink } from '../lib/navigation';
import { empresasJuniores } from '../data/empresasJuniores';

export const Footer: React.FC = () => {

  return (
    <footer className="bg-nuca-dark-blue text-[#cbd5e1] py-16 px-6 sm:px-12 border-t border-white/5 relative z-10">
      <div className="max-w-[1200px] mx-auto flex flex-col gap-12">
        {/* Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Coluna 1: Sobre */}
          <div className="flex flex-col items-start text-left">
            <h2 className="text-white text-lg font-bold mb-6 relative uppercase tracking-wider after:content-[''] after:absolute after:left-0 after:bottom-[-8px] after:bg-nuca-secondary after:w-8 after:h-[3px] after:rounded-full">
              Núcleo Campinas
            </h2>
            <p className="text-slate-400 mt-2 mb-4 text-sm leading-relaxed">
              Representamos, conectamos e potencializamos as Empresas Juniores de Campinas e região.
            </p>
            <p className="text-slate-400 mb-4 text-sm leading-relaxed">
              <strong>Missão:</strong> Formar, por meio da vivência empresarial, líderes comprometidos e capazes de transformar o Brasil.
            </p>
            <span className="bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs font-bold text-nuca-secondary">
              47 EJs • 11 Cidades • 11 IES
            </span>
          </div>

          {/* Coluna 2: Navegação */}
          <div className="flex flex-col items-start text-left">
            <h2 className="text-white text-lg font-bold mb-6 relative uppercase tracking-wider after:content-[''] after:absolute after:left-0 after:bottom-[-8px] after:bg-nuca-secondary after:w-8 after:h-[3px] after:rounded-full">
              Navegação
            </h2>
            <ul className="list-none p-0 mt-2 space-y-3.5 w-full">
              {[
                { label: 'Sobre Nós', href: '/#about', section: 'about' },
                { label: 'Portfólio de Serviços', href: '/#services', section: 'services' },
                // Oculto enquanto o diretório de EJs estiver vazio (noindex)
                ...(empresasJuniores.length > 0 ? [{ label: 'Empresas Juniores de Campinas', href: '/empresas-juniores' }] : []),
                { label: 'O que é uma Empresa Júnior', href: '/o-que-e-empresa-junior' },
                { label: 'Contrate uma Empresa Júnior', href: '/contrate-uma-empresa-junior' },
                { label: 'Seja um Parceiro', href: '/#parceiros', section: 'parceiros' },
                { label: 'Perguntas Frequentes', href: '/#faq', section: 'faq' },
                { label: 'Contato', href: '/#contact', section: 'contact' }
              ].map((item) => (
                <li key={item.href} className="w-full">
                  <a
                    href={item.href}
                    onClick={item.section ? handleSectionLink(item.section) : undefined}
                    className="inline-block text-slate-400 hover:text-nuca-secondary focus:text-nuca-secondary hover:translate-x-1.5 transition-all duration-300 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-nuca-secondary rounded px-1.5 py-0.5 no-underline"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Coluna 3: Fale Conosco */}
          <div className="flex flex-col items-start text-left">
            <h2 className="text-white text-lg font-bold mb-6 relative uppercase tracking-wider after:content-[''] after:absolute after:left-0 after:bottom-[-8px] after:bg-nuca-secondary after:w-8 after:h-[3px] after:rounded-full">
              Fale Conosco
            </h2>
            <p className="text-slate-400 mt-2 mb-6 text-sm leading-relaxed">
              Quer impulsionar sua empresa ou apoiar o MEJ?
            </p>

            <div className="flex items-start mb-4 text-slate-400">
              <Mail className="text-nuca-secondary mr-3 mt-0.5 shrink-0" size={18} />
              <div className="flex flex-col gap-1.5 text-sm font-semibold">
                <a href="mailto:henry.honda@nucleocampinas.org" className="hover:text-white transition-colors duration-200 hover:underline">
                  henry.honda@nucleocampinas.org
                </a>
                {/* <a href="mailto:gabriella.reis@nucleocampinas.org" className="hover:text-white transition-colors duration-200 hover:underline">
                  gabriella.reis@nucleocampinas.org
                </a>
                <a href="mailto:vinicius.lenci@nucleocampinas.org" className="hover:text-white transition-colors duration-200 hover:underline">
                  vinicius.lenci@nucleocampinas.org
                </a> */}
              </div>
            </div>

            <div className="flex items-center text-slate-400 mt-2">
              <MapPin className="text-nuca-secondary mr-3 shrink-0" size={18} />
              <span className="text-sm font-semibold">Campinas e Região, SP</span>
            </div>
          </div>

          {/* Coluna 4: Acompanhe */}
          <div className="flex flex-col items-start text-left">
            <h2 className="text-white text-lg font-bold mb-6 relative uppercase tracking-wider after:content-[''] after:absolute after:left-0 after:bottom-[-8px] after:bg-nuca-secondary after:w-8 after:h-[3px] after:rounded-full">
              Acompanhe
            </h2>
            <div className="flex gap-4 mt-2">
              {[
                { name: 'Instagram', icon: instagramIcon, url: 'https://www.instagram.com/nucleocampinas/' },
                // { name: 'WhatsApp', icon: whatsappIcon, url: '#' },
                { name: 'LinkedIn', icon: linkedinIcon, url: 'https://www.linkedin.com/company/n%C3%BAcleo-das-empresas-juniores-de-campinas/' }
              ].map((social, idx) => (
                <a
                  key={idx}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-white/10 transition-all duration-300 hover:bg-nuca-secondary hover:scale-105 outline-none focus-visible:ring-2 focus-visible:ring-nuca-secondary"
                >
                  <img src={social.icon} loading="lazy" decoding="async" className="w-[60%] h-[60%] object-contain" alt={social.name} />
                </a>
              ))}
            </div>

            <div className="mt-8">
              <h3 className="text-white text-xs font-bold uppercase tracking-widest mb-3">Afiliação</h3>
              <div className="flex gap-3 text-slate-400 font-bold text-xs">
                <a href="https://brasiljunior.org.br/" target="_blank" rel="noopener" className="hover:text-white transition-colors duration-200">BRASIL JÚNIOR</a>
                <span className="text-white/20">|</span>
                <a href="https://fejesp.org.br/" target="_blank" rel="noopener" className="hover:text-white transition-colors duration-200">FEJESP</a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="border-t border-white/5 pt-8 text-center text-slate-500 text-xs flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>&copy; {new Date().getFullYear()} Núcleo Campinas. Todos os direitos reservados.</p>
          <p className="text-slate-600 font-medium">Desenvolvido por &nbsp; 
            <a href="https://infinitech.dev.br/" target="_blank" rel="noopener" className='underline'>Infinitech</a>
          </p>
        </div>
      </div>
    </footer>
  );
};
