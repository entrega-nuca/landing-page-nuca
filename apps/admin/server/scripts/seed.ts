import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb } from '../config/db.js';
import {
  adminUsers,
  faqItems,
  institutionalConfig,
  partners,
  universities,
} from '../models/schema.js';
import { strongPasswordSchema } from '../models/validators.js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const BCRYPT_COST = 12;

const INITIAL_INSTITUTIONAL = {
  id: 1,
  mission:
    'Formar, por meio da vivência empresarial, líderes comprometidos e capazes de transformar o Brasil em um país empreendedor.',
  vision:
    'Consolidar-se como a conexão essencial entre o ambiente universitário e o mercado de trabalho, desenvolvendo as habilidades que o futuro exige.',
  values: [
    'Postura Empreendedora',
    'Compromisso com Resultado',
    'Educação',
    'Juventude',
  ],
  contactEmail: 'henry.honda@nucleocampinas.org',
  citiesCount: 11,
  ejsCount: 47,
  juniorEntrepreneursLabel: '1k+',
  federatedEjsLabel: '+45',
  revenueValue: '+2,2',
  revenueUnit: 'milhões de R$',
  revenueShortLabel: 'R$ +2,2M',
  impactYearsLabel: '+15',
  impactProjectsLabel: '+20',
};

const INITIAL_UNIVERSITIES = [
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
  ...u,
  logoUrl: `/media/universities/${u.slug}.webp`,
  logoAlt: `${u.fullName} (${u.shortName})`,
  displayOrder: idx + 1,
  isActive: true,
}));

const INITIAL_PARTNERS = [
  { name: 'Siemens Energy', slug: 'siemens' },
  { name: 'Renner', slug: 'renner' },
  { name: 'Bosch', slug: 'bosch' },
  { name: 'Raízen', slug: 'raizen' },
  { name: 'Ambev', slug: 'ambev' },
  { name: 'Stone', slug: 'stone' },
  { name: 'Bradesco', slug: 'bradesco' },
  { name: 'TV Globo', slug: 'globo' },
].map((p, idx) => ({
  name: p.name,
  logoUrl: `/media/partners/${p.slug}.svg`,
  logoAlt: p.name,
  websiteUrl: null as string | null,
  displayOrder: idx + 1,
  isActive: true,
}));

const INITIAL_FAQ = [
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
  ...item,
  displayOrder: idx + 1,
  isActive: true,
}));

async function runSeed() {
  if (!process.env.DATABASE_URL) {
    console.error(
      'Erro: DATABASE_URL não encontrada. Configure apps/admin/.env.local ou variável de ambiente antes de rodar o seed.',
    );
    process.exit(1);
  }

  const db = getDb();

  // 1. Configuração institucional (singleton id = 1)
  await db
    .insert(institutionalConfig)
    .values(INITIAL_INSTITUTIONAL)
    .onConflictDoUpdate({
      target: institutionalConfig.id,
      set: {
        mission: INITIAL_INSTITUTIONAL.mission,
        vision: INITIAL_INSTITUTIONAL.vision,
        values: INITIAL_INSTITUTIONAL.values,
        contactEmail: INITIAL_INSTITUTIONAL.contactEmail,
        citiesCount: INITIAL_INSTITUTIONAL.citiesCount,
        ejsCount: INITIAL_INSTITUTIONAL.ejsCount,
        juniorEntrepreneursLabel: INITIAL_INSTITUTIONAL.juniorEntrepreneursLabel,
        federatedEjsLabel: INITIAL_INSTITUTIONAL.federatedEjsLabel,
        revenueValue: INITIAL_INSTITUTIONAL.revenueValue,
        revenueUnit: INITIAL_INSTITUTIONAL.revenueUnit,
        revenueShortLabel: INITIAL_INSTITUTIONAL.revenueShortLabel,
        impactYearsLabel: INITIAL_INSTITUTIONAL.impactYearsLabel,
        impactProjectsLabel: INITIAL_INSTITUTIONAL.impactProjectsLabel,
      },
    });
  console.log('✓ institutional_config sincronizada (id = 1)');

  // 2. Faculdades parceiras (idempotente por slug)
  await db
    .insert(universities)
    .values(INITIAL_UNIVERSITIES)
    .onConflictDoNothing({ target: universities.slug });
  console.log(`✓ universities verificadas (${INITIAL_UNIVERSITIES.length} instituições iniciais)`);

  // 3. Parceiros (idempotente por nome)
  const existingPartners = await db.select({ name: partners.name }).from(partners);
  const existingPartnerNames = new Set(existingPartners.map((p) => p.name));
  const missingPartners = INITIAL_PARTNERS.filter((p) => !existingPartnerNames.has(p.name));
  if (missingPartners.length > 0) {
    await db.insert(partners).values(missingPartners);
  }
  console.log(`✓ partners verificados (${missingPartners.length} adicionados, ${existingPartners.length} já existiam)`);

  // 4. SAC / FAQ (idempotente por pergunta)
  const existingFaq = await db.select({ question: faqItems.question }).from(faqItems);
  const existingQuestions = new Set(existingFaq.map((f) => f.question));
  const missingFaq = INITIAL_FAQ.filter((f) => !existingQuestions.has(f.question));
  if (missingFaq.length > 0) {
    await db.insert(faqItems).values(missingFaq);
  }
  console.log(`✓ faq_items verificados (${missingFaq.length} adicionados, ${existingFaq.length} já existiam)`);

  // 5. Primeiro super_admin (opcional via variáveis de ambiente)
  const seedEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedPassword = process.env.SEED_ADMIN_PASSWORD;
  const seedName = process.env.SEED_ADMIN_NAME?.trim() || 'Administrador NuCa';

  if (seedEmail && seedPassword) {
    const pwdCheck = strongPasswordSchema.safeParse(seedPassword);
    if (!pwdCheck.success) {
      const reasons = pwdCheck.error.issues.map((i) => i.message).join(' ');
      console.error(`Erro: SEED_ADMIN_PASSWORD não atende à política de senha forte. ${reasons}`);
      process.exit(1);
    }

    const existingUser = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.email, seedEmail))
      .limit(1);

    if (existingUser.length === 0) {
      const passwordHash = await bcrypt.hash(seedPassword, BCRYPT_COST);
      await db.insert(adminUsers).values({
        name: seedName,
        email: seedEmail,
        passwordHash,
        role: 'super_admin',
        isActive: true,
      });
      console.log(`✓ super_admin inicial criado para ${seedEmail}`);
    } else {
      console.log(`✓ super_admin ${seedEmail} já existe (nenhuma alteração feita)`);
    }
  } else {
    console.log(
      'ℹ Seed de conteúdo concluído. Para criar o primeiro super_admin, defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD e execute novamente.',
    );
  }
}

runSeed().catch((error) => {
  console.error('Falha ao executar seed:', error);
  process.exit(1);
});
