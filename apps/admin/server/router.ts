import { getDb } from './config/db.js';
import { getServerEnv } from './config/env.js';
import { AuditController } from './controllers/audit.controller.js';
import { AuthController } from './controllers/auth.controller.js';
import { FaqController } from './controllers/faq.controller.js';
import { InstitutionalController } from './controllers/institutional.controller.js';
import { MediaController } from './controllers/media.controller.js';
import { PartnerController } from './controllers/partner.controller.js';
import { PublishController } from './controllers/publish.controller.js';
import { UniversityController } from './controllers/university.controller.js';
import { UserController } from './controllers/user.controller.js';
import { methodNotAllowed, notFound } from './http/errors.js';
import { enforceApiRateLimit } from './middlewares/rateLimit.middleware.js';
import { DrizzleAuditRepository, type AuditRepository } from './repositories/audit.repository.js';
import { DrizzleFaqRepository, type FaqRepository } from './repositories/faq.repository.js';
import {
  DrizzleInstitutionalRepository,
  type InstitutionalRepository,
} from './repositories/institutional.repository.js';
import { VercelBlobMediaRepository, type MediaRepository } from './repositories/media.repository.js';
import { DrizzlePartnerRepository, type PartnerRepository } from './repositories/partner.repository.js';
import { DrizzlePublishRepository, type PublishRepository } from './repositories/publish.repository.js';
import { UpstashRateLimitRepository, type RateLimitRepository } from './repositories/rateLimit.repository.js';
import { DrizzleSessionRepository, type SessionRepository } from './repositories/session.repository.js';
import { DrizzleUniversityRepository, type UniversityRepository } from './repositories/university.repository.js';
import { DrizzleUserRepository, type UserRepository } from './repositories/user.repository.js';
import { AuthService } from './services/auth.service.js';
import { FaqService } from './services/faq.service.js';
import { InstitutionalService } from './services/institutional.service.js';
import { MediaService } from './services/media.service.js';
import { PartnerService } from './services/partner.service.js';
import { PublishService, type FetchLike } from './services/publish.service.js';
import { UniversityService } from './services/university.service.js';
import { UserService } from './services/user.service.js';
import { jsonError, jsonSuccess } from './views/json.view.js';

export interface AdminHandlerDeps {
  userRepo: UserRepository;
  sessionRepo: SessionRepository;
  auditRepo: AuditRepository;
  rateLimitRepo: RateLimitRepository;
  mediaRepo: MediaRepository;
  institutionalRepo: InstitutionalRepository;
  universityRepo: UniversityRepository;
  partnerRepo: PartnerRepository;
  faqRepo: FaqRepository;
  publishRepo: PublishRepository;
  allowedOrigin: string;
  deployHookUrl: string;
  fetchFn?: FetchLike;
  now?: () => Date;
}

function matchSingleSegment(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length);
  if (!rest || rest.includes('/')) return null;
  return decodeURIComponent(rest);
}

export function createAdminHandler(deps: AdminHandlerDeps): (request: Request) => Promise<Response> {
  const authService = new AuthService({
    userRepo: deps.userRepo,
    sessionRepo: deps.sessionRepo,
    auditRepo: deps.auditRepo,
    rateLimitRepo: deps.rateLimitRepo,
    now: deps.now,
  });

  const mediaService = new MediaService({
    mediaRepo: deps.mediaRepo,
    auditRepo: deps.auditRepo,
  });

  const institutionalService = new InstitutionalService({
    institutionalRepo: deps.institutionalRepo,
    universityRepo: deps.universityRepo,
    auditRepo: deps.auditRepo,
    now: deps.now,
  });

  const universityService = new UniversityService({
    universityRepo: deps.universityRepo,
    mediaService,
    auditRepo: deps.auditRepo,
    now: deps.now,
  });

  const partnerService = new PartnerService({
    partnerRepo: deps.partnerRepo,
    mediaService,
    auditRepo: deps.auditRepo,
    now: deps.now,
  });

  const faqService = new FaqService({
    faqRepo: deps.faqRepo,
    auditRepo: deps.auditRepo,
    now: deps.now,
  });

  const userService = new UserService({
    userRepo: deps.userRepo,
    sessionRepo: deps.sessionRepo,
    auditRepo: deps.auditRepo,
    now: deps.now,
  });

  const publishService = new PublishService({
    publishRepo: deps.publishRepo,
    auditRepo: deps.auditRepo,
    deployHookUrl: deps.deployHookUrl,
    fetchFn: deps.fetchFn,
    now: deps.now,
  });

  const authController = new AuthController({ authService, allowedOrigin: deps.allowedOrigin });
  const mediaController = new MediaController({
    authService,
    mediaService,
    allowedOrigin: deps.allowedOrigin,
  });
  const institutionalController = new InstitutionalController({
    authService,
    institutionalService,
    allowedOrigin: deps.allowedOrigin,
  });
  const universityController = new UniversityController({
    authService,
    universityService,
    allowedOrigin: deps.allowedOrigin,
  });
  const partnerController = new PartnerController({
    authService,
    partnerService,
    allowedOrigin: deps.allowedOrigin,
  });
  const faqController = new FaqController({
    authService,
    faqService,
    allowedOrigin: deps.allowedOrigin,
  });
  const userController = new UserController({
    authService,
    userService,
    allowedOrigin: deps.allowedOrigin,
  });
  const auditController = new AuditController({
    authService,
    auditRepo: deps.auditRepo,
  });
  const publishController = new PublishController({
    authService,
    publishService,
    allowedOrigin: deps.allowedOrigin,
  });

  return async (request: Request): Promise<Response> => {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const method = request.method.toUpperCase();

      if (pathname === '/api/health') {
        if (method !== 'GET') throw methodNotAllowed();
        return jsonSuccess({ status: 'ok' });
      }

      await enforceApiRateLimit(request, deps.rateLimitRepo);

      // Auth
      if (pathname === '/api/auth/login') {
        if (method !== 'POST') throw methodNotAllowed();
        return await authController.login(request);
      }
      if (pathname === '/api/auth/logout') {
        if (method !== 'POST') throw methodNotAllowed();
        return await authController.logout(request);
      }
      if (pathname === '/api/auth/me') {
        if (method !== 'GET') throw methodNotAllowed();
        return await authController.me(request);
      }
      if (pathname === '/api/auth/password') {
        if (method !== 'PUT') throw methodNotAllowed();
        return await authController.changePassword(request);
      }

      // Media
      if (pathname === '/api/media/upload') {
        if (method !== 'POST') throw methodNotAllowed();
        return await mediaController.upload(request);
      }

      // Institutional
      if (pathname === '/api/institutional') {
        if (method === 'GET') return await institutionalController.get(request);
        if (method === 'PUT') return await institutionalController.update(request);
        throw methodNotAllowed();
      }

      // Universities (checar /reorder antes de /:id)
      if (pathname === '/api/universities') {
        if (method === 'GET') return await universityController.list(request);
        if (method === 'POST') return await universityController.create(request);
        throw methodNotAllowed();
      }
      if (pathname === '/api/universities/reorder') {
        if (method !== 'PATCH') throw methodNotAllowed();
        return await universityController.reorder(request);
      }
      const universityId = matchSingleSegment(pathname, '/api/universities/');
      if (universityId) {
        if (method === 'PUT') return await universityController.update(request, universityId);
        if (method === 'DELETE') return await universityController.delete(request, universityId);
        throw methodNotAllowed();
      }

      // Partners (checar /reorder antes de /:id)
      if (pathname === '/api/partners') {
        if (method === 'GET') return await partnerController.list(request);
        if (method === 'POST') return await partnerController.create(request);
        throw methodNotAllowed();
      }
      if (pathname === '/api/partners/reorder') {
        if (method !== 'PATCH') throw methodNotAllowed();
        return await partnerController.reorder(request);
      }
      const partnerId = matchSingleSegment(pathname, '/api/partners/');
      if (partnerId) {
        if (method === 'PUT') return await partnerController.update(request, partnerId);
        if (method === 'DELETE') return await partnerController.delete(request, partnerId);
        throw methodNotAllowed();
      }

      // FAQ (checar /reorder antes de /:id)
      if (pathname === '/api/faq') {
        if (method === 'GET') return await faqController.list(request);
        if (method === 'POST') return await faqController.create(request);
        throw methodNotAllowed();
      }
      if (pathname === '/api/faq/reorder') {
        if (method !== 'PATCH') throw methodNotAllowed();
        return await faqController.reorder(request);
      }
      const faqId = matchSingleSegment(pathname, '/api/faq/');
      if (faqId) {
        if (method === 'PUT') return await faqController.update(request, faqId);
        if (method === 'DELETE') return await faqController.delete(request, faqId);
        throw methodNotAllowed();
      }

      // Users (super_admin)
      if (pathname === '/api/users') {
        if (method === 'GET') return await userController.list(request);
        if (method === 'POST') return await userController.create(request);
        throw methodNotAllowed();
      }
      if (pathname.startsWith('/api/users/') && pathname.endsWith('/unlock')) {
        const unlockId = pathname.slice('/api/users/'.length, -'/unlock'.length);
        if (unlockId && !unlockId.includes('/')) {
          if (method !== 'POST') throw methodNotAllowed();
          return await userController.unlock(request, decodeURIComponent(unlockId));
        }
      }
      const userId = matchSingleSegment(pathname, '/api/users/');
      if (userId) {
        if (method === 'PUT') return await userController.update(request, userId);
        if (method === 'DELETE') return await userController.delete(request, userId);
        throw methodNotAllowed();
      }

      // Audit logs (super_admin)
      if (pathname === '/api/audit-logs') {
        if (method !== 'GET') throw methodNotAllowed();
        return await auditController.list(request);
      }

      // Publish
      if (pathname === '/api/publish/status') {
        if (method !== 'GET') throw methodNotAllowed();
        return await publishController.status(request);
      }
      if (pathname === '/api/publish') {
        if (method !== 'POST') throw methodNotAllowed();
        return await publishController.trigger(request);
      }

      throw notFound('Rota não encontrada.');
    } catch (error) {
      return jsonError(error);
    }
  };
}

let cachedDefaultHandler: ((request: Request) => Promise<Response>) | null = null;

export function getDefaultAdminHandler(): (request: Request) => Promise<Response> {
  if (cachedDefaultHandler) return cachedDefaultHandler;

  const env = getServerEnv();
  cachedDefaultHandler = createAdminHandler({
    userRepo: new DrizzleUserRepository(getDb),
    sessionRepo: new DrizzleSessionRepository(getDb),
    auditRepo: new DrizzleAuditRepository(getDb),
    rateLimitRepo: new UpstashRateLimitRepository(),
    mediaRepo: new VercelBlobMediaRepository(),
    institutionalRepo: new DrizzleInstitutionalRepository(getDb),
    universityRepo: new DrizzleUniversityRepository(getDb),
    partnerRepo: new DrizzlePartnerRepository(getDb),
    faqRepo: new DrizzleFaqRepository(getDb),
    publishRepo: new DrizzlePublishRepository(getDb),
    allowedOrigin: env.ADMIN_ORIGIN,
    deployHookUrl: env.VERCEL_DEPLOY_HOOK_URL ?? '',
  });

  return cachedDefaultHandler;
}
