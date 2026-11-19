import React from 'react';
import { ChevronDown } from 'lucide-react';
import { faqItems } from '../data/faq';

// Usa <details>/<summary>: as respostas ficam no HTML mesmo fechadas,
// então o Google lê todo o conteúdo (os dados estruturados FAQPage vêm de src/seo/routes.ts).
export const FaqSection: React.FC = () => {
  return (
    <section id="faq" className="relative w-full bg-white py-20 md:py-28 px-6 sm:px-12">
      <div className="max-w-[880px] mx-auto">
        <div className="text-center mb-12">
          <span className="text-nuca-secondary text-sm font-bold uppercase tracking-widest block mb-3">
            Perguntas frequentes
          </span>
          <h2 className="text-nuca-primary-dark font-rubik text-3xl sm:text-4xl font-bold leading-tight">
            Dúvidas sobre Empresas Juniores em Campinas
          </h2>
        </div>

        <div className="flex flex-col gap-4">
          {faqItems.map((item) => (
            <details
              key={item.question}
              className="group rounded-[20px_0_20px_0] border border-nuca-primary/15 bg-white shadow-sm open:shadow-md open:border-nuca-secondary/40 transition-all duration-300"
            >
              <summary className="flex items-center justify-between gap-6 cursor-pointer list-none px-6 py-5 md:px-8 [&::-webkit-details-marker]:hidden">
                <h3 className="text-nuca-primary-dark font-rubik text-lg md:text-xl font-semibold leading-snug">
                  {item.question}
                </h3>
                <ChevronDown
                  aria-hidden="true"
                  className="shrink-0 text-nuca-secondary transition-transform duration-300 group-open:rotate-180"
                  size={22}
                />
              </summary>
              <p className="px-6 pb-6 md:px-8 text-nuca-text-dark-grey font-rubik text-base md:text-lg leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
