import { assertUuid, parseJsonBody } from '../http/parseBody.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import {
  faqCreateSchema,
  faqUpdateSchema,
  reorderSchema,
} from '../models/validators.js';
import type { AuthService } from '../services/auth.service.js';
import type { FaqService } from '../services/faq.service.js';
import { toFaqView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface FaqControllerDeps {
  authService: AuthService;
  faqService: FaqService;
  allowedOrigin: string;
}

export class FaqController {
  private readonly authService: AuthService;
  private readonly faqService: FaqService;
  private readonly allowedOrigin: string;

  constructor(deps: FaqControllerDeps) {
    this.authService = deps.authService;
    this.faqService = deps.faqService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async list(request: Request): Promise<Response> {
    await requireAuth(request, this.authService);
    const items = await this.faqService.list();
    return jsonSuccess({ items: items.map(toFaqView) });
  }

  async create(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = faqCreateSchema.parse(rawBody);
    const item = await this.faqService.create(input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toFaqView(item) }, { status: 201 });
  }

  async update(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID da pergunta');
    const rawBody = await parseJsonBody(request);
    const input = faqUpdateSchema.parse(rawBody);
    const item = await this.faqService.update(id, input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toFaqView(item) });
  }

  async delete(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID da pergunta');
    await this.faqService.delete(id, {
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
    const items = await this.faqService.reorder(input.ids, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ items: items.map(toFaqView) });
  }
}
