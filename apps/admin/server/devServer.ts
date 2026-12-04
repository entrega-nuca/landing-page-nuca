import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SiteContentSnapshot } from '@nuca/shared';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { getDb, isNeonDatabaseUrl } from './config/db.js';
import { DrizzleAuditRepository, type AuditRepository } from './repositories/audit.repository.js';
import { DrizzleFaqRepository, type FaqRepository } from './repositories/faq.repository.js';
import {
  DrizzleInstitutionalRepository,
  type InstitutionalRepository,
} from './repositories/institutional.repository.js';
import {
  VercelBlobMediaRepository,
  type MediaRepository,
} from './repositories/media.repository.js';
import { DrizzlePartnerRepository, type PartnerRepository } from './repositories/partner.repository.js';
import { DrizzlePublishRepository, type PublishRepository } from './repositories/publish.repository.js';
import {
  UpstashRateLimitRepository,
  type RateLimitRepository,
  type RateLimitResult,
} from './repositories/rateLimit.repository.js';
import { DrizzleSessionRepository, type SessionRepository } from './repositories/session.repository.js';
import { DrizzleUniversityRepository, type UniversityRepository } from './repositories/university.repository.js';
import { DrizzleUserRepository, type UserRepository } from './repositories/user.repository.js';
import { createAdminHandler } from './router.js';
import {
  InMemoryAuditRepository,
  InMemoryFaqRepository,
  InMemoryInstitutionalRepository,
  InMemoryPartnerRepository,
  InMemoryPublishRepository,
  InMemorySessionRepository,
  InMemoryUniversityRepository,
  InMemoryUserRepository,
} from './tests/helpers/inMemoryRepos.js';

const adminRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(adminRoot, '..', '..');

dotenv.config({ path: path.join(adminRoot, '.env.local') });
dotenv.config({ path: path.join(adminRoot, '.env') });

const devUploadsDir = path.join(adminRoot, '.dev-uploads');
const webUniversitiesDir = path.join(repoRoot, 'apps', 'web', 'src', 'assets', 'universidades-parceiras');
const webPartnersDir = path.join(repoRoot, 'apps', 'web', 'src', 'assets', 'icons');
const webSnapshotFile = path.join(repoRoot, 'apps', 'web', 'src', 'data', 'generated', 'siteContent.json');

const SEED_UNIVERSITIES = [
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
];

const SEED_PARTNERS = [
  { name: 'Siemens Energy', slug: 'siemens' },
  { name: 'Renner', slug: 'renner' },
  { name: 'Bosch', slug: 'bosch' },
  { name: 'Raízen', slug: 'raizen' },
  { name: 'Ambev', slug: 'ambev' },
  { name: 'Stone', slug: 'stone' },
  { name: 'Bradesco', slug: 'bradesco' },
  { name: 'TV Globo', slug: 'globo' },
];

const SEED_FAQ = [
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
];

class LocalDevRateLimitRepository implements RateLimitRepository {
  private readonly loginHits = new Map<string, number[]>();
  private readonly apiHits = new Map<string, number[]>();

  private checkSlidingWindow(
    store: Map<string, number[]>,
    key: string,
    max: number,
    windowMs: number,
  ): RateLimitResult {
    const now = Date.now();
    const validHits = (store.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (validHits.length >= max) {
      return { allowed: false, resetAt: validHits[0]! + windowMs };
    }
    validHits.push(now);
    store.set(key, validHits);
    return { allowed: true };
  }

  async checkLoginLimit(ip: string): Promise<RateLimitResult> {
    return this.checkSlidingWindow(this.loginHits, ip, 5, 15 * 60 * 1000);
  }

  async checkApiLimit(ip: string): Promise<RateLimitResult> {
    return this.checkSlidingWindow(this.apiHits, ip, 120, 60 * 1000);
  }
}

class LocalDevMediaRepository implements MediaRepository {
  async uploadWebp(pathname: string, buffer: Buffer): Promise<{ url: string; pathname: string }> {
    const cleanRel = pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(devUploadsDir, cleanRel);
    if (!fullPath.startsWith(devUploadsDir + path.sep)) {
      throw new Error('Caminho de upload inválido.');
    }
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer);
    return {
      url: `/media/uploads/${cleanRel}`,
      pathname: cleanRel,
    };
  }

  async deleteByUrl(url: string): Promise<void> {
    if (!url.startsWith('/media/uploads/')) return;
    const rel = url.slice('/media/uploads/'.length);
    const fullPath = path.resolve(devUploadsDir, rel);
    if (!fullPath.startsWith(devUploadsDir + path.sep)) return;
    await rm(fullPath, { force: true });
  }
}

const MIME_BY_EXT: Record<string, string> = {
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function isSafeFilename(name: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(name) && !name.includes('..');
}

async function tryServeStaticMedia(pathname: string, res: ServerResponse): Promise<boolean> {
  let filePath: string | null = null;

  if (pathname.startsWith('/media/universities/')) {
    const file = pathname.slice('/media/universities/'.length);
    if (isSafeFilename(file)) filePath = path.join(webUniversitiesDir, file);
  } else if (pathname.startsWith('/media/partners/')) {
    const file = pathname.slice('/media/partners/'.length);
    if (isSafeFilename(file)) filePath = path.join(webPartnersDir, file);
  } else if (pathname.startsWith('/media/uploads/')) {
    const rest = pathname.slice('/media/uploads/'.length);
    const parts = rest.split('/');
    if (parts.length === 2 && isSafeFilename(parts[0]!) && isSafeFilename(parts[1]!)) {
      filePath = path.join(devUploadsDir, parts[0]!, parts[1]!);
    }
  } else {
    return false;
  }

  if (!filePath) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Invalid media path');
    return true;
  }

  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_BY_EXT[ext] ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
  return true;
}

async function readIncomingBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

async function toWebRequest(req: IncomingMessage, port: number): Promise<Request> {
  const host = req.headers.host || `localhost:${port}`;
  const url = `http://${host}${req.url || '/'}`;
  const headers = new Headers();

  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }

  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? new Uint8Array(await readIncomingBody(req)) : undefined;

  return new Request(url, {
    method,
    headers,
    ...(body ? { body } : {}),
  });
}

async function writeWebResponse(webRes: Response, nodeRes: ServerResponse): Promise<void> {
  nodeRes.statusCode = webRes.status;

  const setCookies = webRes.headers.getSetCookie?.() ?? [];
  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return;
    nodeRes.setHeader(key, value);
  });
  if (setCookies.length > 0) {
    nodeRes.setHeader('Set-Cookie', setCookies);
  }

  const arrayBuffer = await webRes.arrayBuffer();
  nodeRes.end(Buffer.from(arrayBuffer));
}

async function createSeededMemoryRepos() {
  const now = new Date();
  const userRepo = new InMemoryUserRepository();
  const sessionRepo = new InMemorySessionRepository();
  const auditRepo = new InMemoryAuditRepository();
  const institutionalRepo = new InMemoryInstitutionalRepository();
  const universityRepo = new InMemoryUniversityRepository();
  const partnerRepo = new InMemoryPartnerRepository();
  const faqRepo = new InMemoryFaqRepository();
  const publishRepo = new InMemoryPublishRepository();

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@nucleocampinas.org').trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Nuca@2026DevAdmin!';
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Administrador NuCa';

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  userRepo.seed({
    id: randomUUID(),
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: 'super_admin',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  });

  for (let i = 0; i < SEED_UNIVERSITIES.length; i += 1) {
    const u = SEED_UNIVERSITIES[i]!;
    await universityRepo.create(
      {
        slug: u.slug,
        shortName: u.shortName,
        fullName: u.fullName,
        logoUrl: `/media/universities/${u.slug}.webp`,
        logoAlt: `${u.fullName} (${u.shortName})`,
        displayOrder: i + 1,
        isActive: true,
      },
      now,
    );
  }

  for (let i = 0; i < SEED_PARTNERS.length; i += 1) {
    const p = SEED_PARTNERS[i]!;
    await partnerRepo.create(
      {
        name: p.name,
        logoUrl: `/media/partners/${p.slug}.svg`,
        logoAlt: p.name,
        websiteUrl: null,
        displayOrder: i + 1,
        isActive: true,
      },
      now,
    );
  }

  for (let i = 0; i < SEED_FAQ.length; i += 1) {
    const f = SEED_FAQ[i]!;
    await faqRepo.create(
      {
        question: f.question,
        answer: f.answer,
        displayOrder: i + 1,
        isActive: true,
      },
      now,
    );
  }

  return {
    adminEmail,
    userRepo,
    sessionRepo,
    auditRepo,
    institutionalRepo,
    universityRepo,
    partnerRepo,
    faqRepo,
    publishRepo,
  };
}

async function syncLocalWebSnapshot(repos: {
  institutionalRepo: InstitutionalRepository;
  universityRepo: UniversityRepository;
  partnerRepo: PartnerRepository;
  faqRepo: FaqRepository;
}): Promise<void> {
  const [inst, allUnis, allPartners, allFaq] = await Promise.all([
    repos.institutionalRepo.get(),
    repos.universityRepo.listAll(),
    repos.partnerRepo.listAll(),
    repos.faqRepo.listAll(),
  ]);

  if (!inst) return;

  const activeUnis = allUnis.filter((u) => u.isActive);
  const activePartners = allPartners.filter((p) => p.isActive);
  const activeFaq = allFaq.filter((f) => f.isActive);

  const timestamps = [
    inst.updatedAt.toISOString(),
    ...activeUnis.map((u) => u.updatedAt.toISOString()),
    ...activePartners.map((p) => p.updatedAt.toISOString()),
    ...activeFaq.map((f) => f.updatedAt.toISOString()),
  ];
  const lastContentUpdate = timestamps.reduce((max, cur) => (cur > max ? cur : max), timestamps[0]!);

  const snapshot: SiteContentSnapshot = {
    institutional: {
      mission: inst.mission,
      vision: inst.vision,
      values: inst.values,
      contactEmail: inst.contactEmail,
      citiesCount: inst.citiesCount,
      ejsCount: inst.ejsCount,
      institutionsCount: activeUnis.length,
      juniorEntrepreneursLabel: inst.juniorEntrepreneursLabel,
      federatedEjsLabel: inst.federatedEjsLabel,
      revenueValue: inst.revenueValue,
      revenueUnit: inst.revenueUnit,
      revenueShortLabel: inst.revenueShortLabel,
      impactYearsLabel: inst.impactYearsLabel,
      impactProjectsLabel: inst.impactProjectsLabel,
      updatedAt: inst.updatedAt.toISOString(),
    },
    universities: activeUnis.map((u) => ({
      id: u.id,
      slug: u.slug,
      shortName: u.shortName,
      fullName: u.fullName,
      logoUrl: u.logoUrl,
      logoAlt: u.logoAlt,
      displayOrder: u.displayOrder,
    })),
    partners: activePartners.map((p) => ({
      id: p.id,
      name: p.name,
      logoUrl: p.logoUrl,
      logoAlt: p.logoAlt,
      websiteUrl: p.websiteUrl,
      displayOrder: p.displayOrder,
    })),
    faq: activeFaq.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      displayOrder: f.displayOrder,
    })),
    generatedAt: new Date().toISOString(),
    lastContentUpdate,
  };

  await mkdir(path.dirname(webSnapshotFile), { recursive: true });
  await writeFile(webSnapshotFile, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf-8');
  console.log('[dev-api] Snapshot local do site público atualizado em apps/web/src/data/generated/siteContent.json');
}

async function startDevServer() {
  const useMemoryMode =
    process.argv.includes('--memory') || process.env.DEV_IN_MEMORY === '1';
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!useMemoryMode && !databaseUrl) {
    console.error(
      '\nErro: DATABASE_URL não configurada.\n' +
        'Crie apps/admin/.env.local ou rode `npm run dev:admin:api:memory` para usar o modo em memória.\n',
    );
    process.exit(1);
  }

  const hasUpstash = Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
  const deployHookUrl =
    process.env.VERCEL_DEPLOY_HOOK_URL?.trim() || 'http://localhost:3001/__dev-deploy-hook';
  const allowedOrigin = process.env.ADMIN_ORIGIN?.trim() || 'http://localhost:5174';
  const port = Number(process.env.ADMIN_API_PORT || 3001);

  let userRepo: UserRepository;
  let sessionRepo: SessionRepository;
  let auditRepo: AuditRepository;
  let institutionalRepo: InstitutionalRepository;
  let universityRepo: UniversityRepository;
  let partnerRepo: PartnerRepository;
  let faqRepo: FaqRepository;
  let publishRepo: PublishRepository;
  let dbLabel: string;

  if (useMemoryMode) {
    const seeded = await createSeededMemoryRepos();
    userRepo = seeded.userRepo;
    sessionRepo = seeded.sessionRepo;
    auditRepo = seeded.auditRepo;
    institutionalRepo = seeded.institutionalRepo;
    universityRepo = seeded.universityRepo;
    partnerRepo = seeded.partnerRepo;
    faqRepo = seeded.faqRepo;
    publishRepo = seeded.publishRepo;
    dbLabel = `Memória local (pré-populada; super_admin: ${seeded.adminEmail})`;
  } else {
    userRepo = new DrizzleUserRepository(getDb);
    sessionRepo = new DrizzleSessionRepository(getDb);
    auditRepo = new DrizzleAuditRepository(getDb);
    institutionalRepo = new DrizzleInstitutionalRepository(getDb);
    universityRepo = new DrizzleUniversityRepository(getDb);
    partnerRepo = new DrizzlePartnerRepository(getDb);
    faqRepo = new DrizzleFaqRepository(getDb);
    publishRepo = new DrizzlePublishRepository(getDb);
    dbLabel = isNeonDatabaseUrl(databaseUrl!) ? 'Neon Serverless' : 'PostgreSQL local (pg)';
  }

  const handler = createAdminHandler({
    userRepo,
    sessionRepo,
    auditRepo,
    rateLimitRepo: hasUpstash ? new UpstashRateLimitRepository() : new LocalDevRateLimitRepository(),
    mediaRepo: hasBlob ? new VercelBlobMediaRepository() : new LocalDevMediaRepository(),
    institutionalRepo,
    universityRepo,
    partnerRepo,
    faqRepo,
    publishRepo,
    allowedOrigin,
    deployHookUrl,
    fetchFn: process.env.VERCEL_DEPLOY_HOOK_URL?.trim()
      ? undefined
      : async () => {
          await syncLocalWebSnapshot({
            institutionalRepo,
            universityRepo,
            partnerRepo,
            faqRepo,
          });
          return new Response(JSON.stringify({ job: { id: 'local-dev' } }), { status: 201 });
        },
  });

  const server = createServer(async (req, res) => {
    try {
      const urlPath = (req.url || '/').split('?')[0] || '/';
      if (req.method?.toUpperCase() === 'GET' && urlPath.startsWith('/media/')) {
        const served = await tryServeStaticMedia(urlPath, res);
        if (served) return;
      }

      const webReq = await toWebRequest(req, port);
      const webRes = await handler(webReq);
      await writeWebResponse(webRes, res);
    } catch (error) {
      console.error('[dev-api] erro inesperado:', error);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Erro interno.' } }));
    }
  });

  server.listen(port, () => {
    console.log(`\n✓ API Admin local rodando em http://localhost:${port}`);
    console.log(`  • Banco: ${dbLabel}`);
    console.log(`  • Rate Limit: ${hasUpstash ? 'Upstash Redis' : 'Memória local (dev)'}`);
    console.log(`  • Mídia: ${hasBlob ? 'Vercel Blob' : 'Disco local (.dev-uploads)'}`);
    console.log(`  • Origem CSRF permitida: ${allowedOrigin}\n`);
  });
}

await startDevServer();
