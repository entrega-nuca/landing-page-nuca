// Diretório das Empresas Juniores ligadas ao Núcleo Campinas.
// Quando esta lista for preenchida, a página /empresas-juniores passa a exibir
// os cartões de cada EJ automaticamente (agrupados por instituição) e os dados
// também entram no JSON-LD da organização.
//
// `universityId` deve corresponder a um `id` de UniversitiesSection.tsx
// (unicamp, ufscar, usp, unesp, mackenzie, facamp, ifsp, mandic, fmj, fkb, fesb).
//
// Exemplo:
// {
//   name: 'Nome da EJ',
//   universityId: 'unicamp',
//   city: 'Campinas',
//   areas: ['Gestão', 'Finanças'],
//   description: 'Consultoria em gestão e finanças para pequenas e médias empresas.',
//   url: 'https://site-da-ej.com.br',
//   instagram: 'https://www.instagram.com/perfil-da-ej/',
// },
export interface EmpresaJunior {
  name: string;
  universityId: string;
  city: string;
  areas: string[];
  description?: string;
  url?: string;
  instagram?: string;
}

export const empresasJuniores: EmpresaJunior[] = [];
