import type {
  FaqEntry,
  InstitutionalData,
  PartnerItem,
  SiteContentSnapshot,
  UniversityItem,
} from '@nuca/shared';
import rawSnapshot from './generated/siteContent.json';

const universityLogoAssets = import.meta.glob<string>('../assets/universidades-parceiras/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const partnerLogoAssets = import.meta.glob<string>('../assets/icons/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

function resolveUniversityLogoUrl(rawUrl: string): string {
  const prefix = '/media/universities/';
  if (rawUrl.startsWith(prefix)) {
    const filename = rawUrl.slice(prefix.length);
    return universityLogoAssets[`../assets/universidades-parceiras/${filename}`] ?? rawUrl;
  }
  return rawUrl;
}

function resolvePartnerLogoUrl(rawUrl: string): string {
  const prefix = '/media/partners/';
  if (rawUrl.startsWith(prefix)) {
    const filename = rawUrl.slice(prefix.length);
    return partnerLogoAssets[`../assets/icons/${filename}`] ?? rawUrl;
  }
  return rawUrl;
}

const snapshot = rawSnapshot as SiteContentSnapshot;

export const institutional: InstitutionalData = snapshot.institutional;

export const universities: UniversityItem[] = snapshot.universities.map((u) => ({
  ...u,
  logoUrl: resolveUniversityLogoUrl(u.logoUrl),
}));

export const partners: PartnerItem[] = snapshot.partners.map((p) => ({
  ...p,
  logoUrl: resolvePartnerLogoUrl(p.logoUrl),
}));

export const faqItems: FaqEntry[] = snapshot.faq;

export const lastContentUpdate: string = snapshot.lastContentUpdate;
export const lastModifiedDate: string = snapshot.lastContentUpdate.slice(0, 10);

export const siteContent: SiteContentSnapshot = {
  ...snapshot,
  universities,
  partners,
};
