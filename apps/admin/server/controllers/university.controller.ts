import { assertUuid, parseJsonBody } from '../http/parseBody.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import {
  reorderSchema,
  universityCreateSchema,
  universityUpdateSchema,
} from '../models/validators.js';
import type { AuthService } from '../services/auth.service.js';
import type { UniversityService } from '../services/university.service.js';
import { toUniversityView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface UniversityControllerDeps {
  authService: AuthService;
  universityService: UniversityService;
  allowedOrigin: string;
}

export class UniversityController {
  private readonly authService: AuthService;
  private readonly universityService: UniversityService;
  private readonly allowedOrigin: string;

  constructor(deps: UniversityControllerDeps) {
    this.authService = deps.authService;
    this.universityService = deps.universityService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async list(request: Request): Promise<Response> {
    await requireAuth(request, this.authService);
    const { items, activeCount } = await this.universityService.list();
    return jsonSuccess({
      items: items.map(toUniversityView),
      institutionsCount: activeCount,
    });
  }

  async create(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = universityCreateSchema.parse(rawBody);
    const { item, institutionsCount } = await this.universityService.create(input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess(
      { item: toUniversityView(item), institutionsCount },
      { status: 201 },
    );
  }

  async update(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID da faculdade');
    const rawBody = await parseJsonBody(request);
    const input = universityUpdateSchema.parse(rawBody);
    const { item, institutionsCount } = await this.universityService.update(id, input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toUniversityView(item), institutionsCount });
  }

  async delete(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID da faculdade');
    const { institutionsCount } = await this.universityService.delete(id, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ ok: true, institutionsCount });
  }

  async reorder(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = reorderSchema.parse(rawBody);
    const { items } = await this.universityService.reorder(input.ids, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ items: items.map(toUniversityView) });
  }
}
