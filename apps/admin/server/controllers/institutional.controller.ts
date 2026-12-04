import { parseJsonBody } from '../http/parseBody.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { institutionalUpdateSchema } from '../models/validators.js';
import type { AuthService } from '../services/auth.service.js';
import type { InstitutionalService } from '../services/institutional.service.js';
import { toInstitutionalView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface InstitutionalControllerDeps {
  authService: AuthService;
  institutionalService: InstitutionalService;
  allowedOrigin: string;
}

export class InstitutionalController {
  private readonly authService: AuthService;
  private readonly institutionalService: InstitutionalService;
  private readonly allowedOrigin: string;

  constructor(deps: InstitutionalControllerDeps) {
    this.authService = deps.authService;
    this.institutionalService = deps.institutionalService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async get(request: Request): Promise<Response> {
    await requireAuth(request, this.authService);
    const { config, institutionsCount } = await this.institutionalService.get();
    return jsonSuccess({ data: toInstitutionalView(config, institutionsCount) });
  }

  async update(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = institutionalUpdateSchema.parse(rawBody);
    const { config, institutionsCount } = await this.institutionalService.update(input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ data: toInstitutionalView(config, institutionsCount) });
  }
}
