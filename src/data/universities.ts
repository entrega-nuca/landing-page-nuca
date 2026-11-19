// Importações estáticas dos logotipos para garantir que o Vite empacote e carregue todos com sucesso
import unicampLogo from '../assets/universidades-parceiras/unicamp.webp';
import ufscarLogo from '../assets/universidades-parceiras/ufscar.webp';
import uspLogo from '../assets/universidades-parceiras/usp.webp';
import unespLogo from '../assets/universidades-parceiras/unesp.webp';
import mackenzieLogo from '../assets/universidades-parceiras/mackenzie.webp';
import facampLogo from '../assets/universidades-parceiras/facamp.webp';
import ifspLogo from '../assets/universidades-parceiras/ifsp.webp';
import mandicLogo from '../assets/universidades-parceiras/mandic.webp';
import fmjLogo from '../assets/universidades-parceiras/fmj.webp';
import fkbLogo from '../assets/universidades-parceiras/fkb.webp';
import fesbLogo from '../assets/universidades-parceiras/fesb.webp';

export interface University {
  id: string;
  shortName: string;
  fullName: string;
  logo: string;
}

export const universities: University[] = [
  { id: 'unicamp', shortName: 'UNICAMP', fullName: 'Universidade Estadual de Campinas', logo: unicampLogo },
  { id: 'ufscar', shortName: 'UFSCar', fullName: 'Universidade Federal de São Carlos', logo: ufscarLogo },
  { id: 'usp', shortName: 'USP', fullName: 'Universidade de São Paulo', logo: uspLogo },
  { id: 'unesp', shortName: 'UNESP', fullName: 'Universidade Estadual Paulista', logo: unespLogo },
  { id: 'mackenzie', shortName: 'Mackenzie', fullName: 'Universidade Presbiteriana Mackenzie', logo: mackenzieLogo },
  { id: 'facamp', shortName: 'FACAMP', fullName: 'Faculdades de Campinas', logo: facampLogo },
  { id: 'ifsp', shortName: 'IFSP', fullName: 'Instituto Federal de São Paulo', logo: ifspLogo },
  { id: 'mandic', shortName: 'SLMandic', fullName: 'Faculdade São Leopoldo Mandic', logo: mandicLogo },
  { id: 'fmj', shortName: 'FMJ', fullName: 'Faculdade de Medicina de Jundiaí', logo: fmjLogo },
  { id: 'fkb', shortName: 'FKB', fullName: 'Fundação Karnig Bazarian', logo: fkbLogo },
  { id: 'fesb', shortName: 'FESB', fullName: 'Fundação de Ensino Superior de Bragança Paulista', logo: fesbLogo },
];
