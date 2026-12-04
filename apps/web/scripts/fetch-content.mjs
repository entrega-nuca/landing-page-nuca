import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { neon } from '@neondatabase/serverless';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local') });
dotenv.config({ path: path.join(root, '.env') });

const outputFile = path.join(root, 'src', 'data', 'generated', 'siteContent.json');

const FALLBACK_UNIVERSITIES = [
  { slug: 'unicamp', shortName: 'UNICAMP', fullName: 'Universidade Estadual de Campinas' },
  { slug: 'ufscar', shortName: 'UFSCar', fullName: 'Universidade Federal de São Carlos' },
  { slug: 'usp', shortName: 'USP', fullName: 'Universidade de São Paulo' },
  { slug: 'unesp', shortName: 'UNESP', fullName: 'Universidade Estadual Paulista' },
  { slug: 'mackenzie', shortName: 'Mackenzie', fullName: 'Universidade Presbiteriana Mackenzie' },
  { slug: 'facamp', shortName: 'FACAMP', fullName: 'Faculdades de Campinas' },
  { slug: 'ifsp', shortName: 'IFSP', fullName: 'Instituto Federal de São Paulo' },
  { slug: 'mandic', shortName: 'SLMandic', fullName: 'Faculdade São Leopoldo Mandic' },
  { slug: 'fmj', shortName: 'FMJ', fullName: 'Faculdade de Medicina de Jundiaí' },
  { slug: 'fkb', shortName: 'FKB', fullName: 'Fundação Karnig Bazarian' },
  { slug: 'fesb', shortName: 'FESB', fullName: 'Fundação de Ensino Superior de Bragança Paulista' },
].map((u, idx) => ({
  id: `fallback-uni-${u.slug}`,
  slug: u.slug,
  shortName: u.shortName,
  fullName: u.fullName,
  logoUrl: `/media/universities/${u.slug}.webp`,
  logoAlt: `${u.fullName} (${u.shortName})`,
  displayOrder: idx + 1,
}));

const FALLBACK_PARTNERS = [
  { name: 'Siemens Energy', slug: 'siemens' },
  { name: 'Renner', slug: 'renner' },
  { name: 'Bosch', slug: 'bosch' },
  { name: 'Raízen', slug: 'raizen' },
  { name: 'Ambev', slug: 'ambev' },
  { name: 'Stone', slug: 'stone' },
  { name: 'Bradesco', slug: 'bradesco' },
  { name: 'TV Globo', slug: 'globo' },
].map((p, idx) => ({
  id: `fallback-partner-${p.slug}`,
  name: p.name,
  logoUrl: `/media/partners/${p.slug}.svg`,
  logoAlt: p.name,
  websiteUrl: null,
  displayOrder: idx + 1,
}));

const FALLBACK_FAQ = [
  {
    question: 'O que é o Núcleo Campinas?',
    answer:
      'O Núcleo Campinas (NuCa) é a organização que representa, conecta e potencializa o Movimento Empresa Júnior na região de Campinas. Reunimos 47 Empresas Juniores de 11 cidades e 11 instituições de ensino superior, dando suporte às EJs e servindo de ponte entre elas, o mercado e as universidades.',
  },
  {
    question: 'O que é uma empresa júnior?',
    answer:
      'Uma empresa júnior é uma associação civil sem fins lucrativos, formada e gerida exclusivamente por estudantes de graduação, que realiza projetos e serviços para empresas e pessoas com a orientação de professores. A atividade é reconhecida pela Lei nº 13.267/2016.',
  },
  {
    question: 'Quais empresas juniores existem em Campinas e região?',
    answer:
      'A região de Campinas conta com 47 Empresas Juniores ligadas ao Núcleo Campinas, em 11 cidades, vindas de instituições como Unicamp, USP, UNESP, UFSCar, FACAMP, Mackenzie, IFSP e outras. Elas atuam em áreas como gestão, finanças, desenvolvimento de software, engenharia, arquitetura, química, saúde, meio ambiente e educação.',
  },
  {
    question: 'Como contratar uma empresa júnior em Campinas?',
    answer:
      'Basta entrar em contato com o Núcleo Campinas pelo formulário do site contando a sua necessidade. Nós indicamos a Empresa Júnior mais adequada para o seu projeto, e ela faz o diagnóstico e a proposta diretamente com você.',
  },
  {
    question: 'Quanto custa um projeto com uma empresa júnior?',
    answer:
      'O valor depende do escopo de cada projeto, mas, por serem organizações sem fins lucrativos formadas por estudantes, as Empresas Juniores costumam oferecer preços mais acessíveis que consultorias tradicionais, sem abrir mão da qualidade e da orientação de professores.',
  },
  {
    question: 'Minha empresa júnior pode fazer parte do Núcleo Campinas?',
    answer:
      'Sim. Se a sua Empresa Júnior é da região de Campinas, entre em contato pelo formulário do site e a nossa equipe explica como funciona o processo para fazer parte da rede do Núcleo Campinas.',
  },
].map((item, idx) => ({
  id: `fallback-faq-${idx + 1}`,
  question: item.question,
  answer: item.answer,
  displayOrder: idx + 1,
}));

const FALLBACK_SNAPSHOT = {
  institutional: {
    mission:
      'Formar, por meio da vivência empresarial, líderes comprometidos e capazes de transformar o Brasil em um país empreendedor.',
    vision:
      'Consolidar-se como a conexão essencial entre o ambiente universitário e o mercado de trabalho, desenvolvendo as habilidades que o futuro exige.',
    values: ['Postura Empreendedora', 'Compromisso com Resultado', 'Educação', 'Juventude'],
    contactEmail: 'henry.honda@nucleocampinas.org',
    citiesCount: 11,
    ejsCount: 47,
    institutionsCount: FALLBACK_UNIVERSITIES.length,
    juniorEntrepreneursLabel: '1k+',
    federatedEjsLabel: '+45',
    revenueValue: '+2,2',
    revenueUnit: 'milhões de R$',
    revenueShortLabel: 'R$ +2,2M',
    impactYearsLabel: '+15',
    impactProjectsLabel: '+20',
    updatedAt: '2026-11-18T00:00:00.000Z',
  },
  universities: FALLBACK_UNIVERSITIES,
  partners: FALLBACK_PARTNERS,
  faq: FALLBACK_FAQ,
  generatedAt: '2026-11-18T00:00:00.000Z',
  lastContentUpdate: '2026-11-18T00:00:00.000Z',
};

function toIsoDate(value, fallback = '2026-11-18T00:00:00.000Z') {
  if (!value) return fallback;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
}

function isNeonUrl(databaseUrl) {
  try {
    return new URL(databaseUrl).hostname.toLowerCase().endsWith('.neon.tech');
  } catch {
    return false;
  }
}

async function fetchFromDatabase(databaseUrl) {
  const queries = {
    institutional: `
      SELECT
        mission,
        vision,
        values,
        contact_email,
        cities_count,
        ejs_count,
        junior_entrepreneurs_label,
        federated_ejs_label,
        revenue_value,
        revenue_unit,
        revenue_short_label,
        impact_years_label,
        impact_projects_label,
        updated_at
      FROM institutional_config
      WHERE id = 1
      LIMIT 1
    `,
    universities: `
      SELECT id, slug, short_name, full_name, logo_url, logo_alt, display_order, updated_at
      FROM universities
      WHERE is_active = true
      ORDER BY display_order ASC, created_at ASC
    `,
    partners: `
      SELECT id, name, logo_url, logo_alt, website_url, display_order, updated_at
      FROM partners
      WHERE is_active = true
      ORDER BY display_order ASC, created_at ASC
    `,
    faq: `
      SELECT id, question, answer, display_order, updated_at
      FROM faq_items
      WHERE is_active = true
      ORDER BY display_order ASC, created_at ASC
    `,
  };

  let instRows;
  let uniRows;
  let partnerRows;
  let faqRows;

  if (isNeonUrl(databaseUrl)) {
    const sql = neon(databaseUrl);
    [instRows, uniRows, partnerRows, faqRows] = await Promise.all([
      sql`
        SELECT
          mission,
          vision,
          values,
          contact_email,
          cities_count,
          ejs_count,
          junior_entrepreneurs_label,
          federated_ejs_label,
          revenue_value,
          revenue_unit,
          revenue_short_label,
          impact_years_label,
          impact_projects_label,
          updated_at
        FROM institutional_config
        WHERE id = 1
        LIMIT 1
      `,
      sql`
        SELECT id, slug, short_name, full_name, logo_url, logo_alt, display_order, updated_at
        FROM universities
        WHERE is_active = true
        ORDER BY display_order ASC, created_at ASC
      `,
      sql`
        SELECT id, name, logo_url, logo_alt, website_url, display_order, updated_at
        FROM partners
        WHERE is_active = true
        ORDER BY display_order ASC, created_at ASC
      `,
      sql`
        SELECT id, question, answer, display_order, updated_at
        FROM faq_items
        WHERE is_active = true
        ORDER BY display_order ASC, created_at ASC
      `,
    ]);
  } else {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      const [instRes, uniRes, partnerRes, faqRes] = await Promise.all([
        client.query(queries.institutional),
        client.query(queries.universities),
        client.query(queries.partners),
        client.query(queries.faq),
      ]);
      instRows = instRes.rows;
      uniRows = uniRes.rows;
      partnerRows = partnerRes.rows;
      faqRows = faqRes.rows;
    } finally {
      await client.end();
    }
  }

  const inst = instRows[0];
  if (!inst) {
    throw new Error('Registro institutional_config (id = 1) não encontrado no banco.');
  }

  const timestamps = [
    toIsoDate(inst.updated_at),
    ...uniRows.map((r) => toIsoDate(r.updated_at)),
    ...partnerRows.map((r) => toIsoDate(r.updated_at)),
    ...faqRows.map((r) => toIsoDate(r.updated_at)),
  ];

  const lastContentUpdate = timestamps.reduce((max, cur) => (cur > max ? cur : max), timestamps[0]);

  return {
    institutional: {
      mission: String(inst.mission),
      vision: String(inst.vision),
      values: Array.isArray(inst.values) ? inst.values.map(String) : [],
      contactEmail: String(inst.contact_email),
      citiesCount: Number(inst.cities_count),
      ejsCount: Number(inst.ejs_count),
      institutionsCount: uniRows.length,
      juniorEntrepreneursLabel: String(inst.junior_entrepreneurs_label),
      federatedEjsLabel: String(inst.federated_ejs_label),
      revenueValue: String(inst.revenue_value),
      revenueUnit: String(inst.revenue_unit),
      revenueShortLabel: String(inst.revenue_short_label),
      impactYearsLabel: String(inst.impact_years_label),
      impactProjectsLabel: String(inst.impact_projects_label),
      updatedAt: toIsoDate(inst.updated_at),
    },
    universities: uniRows.map((u) => ({
      id: String(u.id),
      slug: String(u.slug),
      shortName: String(u.short_name),
      fullName: String(u.full_name),
      logoUrl: String(u.logo_url),
      logoAlt: String(u.logo_alt),
      displayOrder: Number(u.display_order),
    })),
    partners: partnerRows.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      logoUrl: String(p.logo_url),
      logoAlt: String(p.logo_alt),
      websiteUrl: p.website_url ? String(p.website_url) : null,
      displayOrder: Number(p.display_order),
    })),
    faq: faqRows.map((f) => ({
      id: String(f.id),
      question: String(f.question),
      answer: String(f.answer),
      displayOrder: Number(f.display_order),
    })),
    generatedAt: new Date().toISOString(),
    lastContentUpdate,
  };
}

async function main() {
  let snapshot = FALLBACK_SNAPSHOT;
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    try {
      snapshot = await fetchFromDatabase(databaseUrl);
      console.log(
        `✓ Snapshot carregado do Neon Postgres (${snapshot.universities.length} IES, ${snapshot.partners.length} parceiros, ${snapshot.faq.length} FAQs)`,
      );
    } catch (error) {
      if (process.env.VERCEL === '1') {
        console.error('Erro fatal ao buscar snapshot do banco em produção:', error);
        process.exit(1);
      }
      console.warn('⚠ Falha ao consultar Neon Postgres localmente; usando snapshot fallback.', error);
    }
  } else {
    console.log('ℹ DATABASE_URL ausente — usando snapshot fallback local.');
  }

  mkdirSync(path.dirname(outputFile), { recursive: true });
  writeFileSync(outputFile, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf-8');
  console.log(`✓ Snapshot gravado em ${path.relative(root, outputFile)}`);
}

await main();
