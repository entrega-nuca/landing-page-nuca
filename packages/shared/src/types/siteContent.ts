export interface InstitutionalData {
  mission: string;
  vision: string;
  values: string[];
  contactEmail: string;
  citiesCount: number;
  ejsCount: number;
  /** Calculado automaticamente a partir da quantidade de faculdades parceiras ativas. */
  institutionsCount: number;
  juniorEntrepreneursLabel: string;
  federatedEjsLabel: string;
  revenueValue: string;
  revenueUnit: string;
  revenueShortLabel: string;
  impactYearsLabel: string;
  impactProjectsLabel: string;
  updatedAt: string;
}

export interface UniversityItem {
  id: string;
  slug: string;
  shortName: string;
  fullName: string;
  logoUrl: string;
  logoAlt: string;
  displayOrder: number;
}

export interface PartnerItem {
  id: string;
  name: string;
  logoUrl: string;
  logoAlt: string;
  websiteUrl: string | null;
  displayOrder: number;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
}

export interface SiteContentSnapshot {
  institutional: InstitutionalData;
  universities: UniversityItem[];
  partners: PartnerItem[];
  faq: FaqEntry[];
  generatedAt: string;
  lastContentUpdate: string;
}
