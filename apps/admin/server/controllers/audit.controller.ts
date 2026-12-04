import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthService } from '../services/auth.service.js';
import { toAuditLogView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface AuditControllerDeps {
  authService: AuthService;
  auditRepo: AuditRepository;
}

export class AuditController {
  private readonly authService: AuthService;
  private readonly auditRepo: AuditRepository;

  constructor(deps: AuditControllerDeps) {
    this.authService = deps.authService;
    this.auditRepo = deps.auditRepo;
  }

  async list(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);

    const url = new URL(request.url);
    const rawLimit = Number(url.searchParams.get('limit') ?? 50);
    const rawOffset = Number(url.searchParams.get('offset') ?? 0);
    const entity = url.searchParams.get('entity')?.trim() || undefined;

    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100) : 50;
    const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

    const items = await this.auditRepo.listRecent({ limit, offset, entity });
    return jsonSuccess({ items: items.map(toAuditLogView) });
  }
}
