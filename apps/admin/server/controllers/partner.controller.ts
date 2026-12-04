import { assertUuid, parseJsonBody } from '../http/parseBody.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import {
  partnerCreateSchema,
  partnerUpdateSchema,
  reorderSchema,
} from '../models/validators.js';
import type { AuthService } from '../services/auth.service.js';
import type { PartnerService } from '../services/partner.service.js';
import { toPartnerView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface PartnerControllerDeps {
  authService: AuthService;
  partnerService: PartnerService;
  allowedOrigin: string;
}

export class PartnerController {
  private readonly authService: AuthService;
  private readonly partnerService: PartnerService;
  private readonly allowedOrigin: string;

  constructor(deps: PartnerControllerDeps) {
    this.authService = deps.authService;
    this.partnerService = deps.partnerService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async list(request: Request): Promise<Response> {
    await requireAuth(request, this.authService);
    const items = await this.partnerService.list();
    return jsonSuccess({ items: items.map(toPartnerView) });
  }

  async create(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = partnerCreateSchema.parse(rawBody);
    const item = await this.partnerService.create(input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toPartnerView(item) }, { status: 201 });
  }

  async update(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID do parceiro');
    const rawBody = await parseJsonBody(request);
    const input = partnerUpdateSchema.parse(rawBody);
    const item = await this.partnerService.update(id, input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toPartnerView(item) });
  }

  async delete(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID do parceiro');
    await this.partnerService.delete(id, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ ok: true });
  }

  async reorder(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = reorderSchema.parse(rawBody);
    const items = await this.partnerService.reorder(input.ids, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ items: items.map(toPartnerView) });
  }
}
