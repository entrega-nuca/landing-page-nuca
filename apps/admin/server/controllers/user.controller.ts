import { assertUuid, parseJsonBody } from '../http/parseBody.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { createUserSchema, updateUserSchema } from '../models/validators.js';
import type { AuthService } from '../services/auth.service.js';
import type { UserService } from '../services/user.service.js';
import { jsonSuccess } from '../views/json.view.js';
import { toPublicUser } from '../views/user.view.js';

export interface UserControllerDeps {
  authService: AuthService;
  userService: UserService;
  allowedOrigin: string;
}

export class UserController {
  private readonly authService: AuthService;
  private readonly userService: UserService;
  private readonly allowedOrigin: string;

  constructor(deps: UserControllerDeps) {
    this.authService = deps.authService;
    this.userService = deps.userService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async list(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);

    const items = await this.userService.list();
    return jsonSuccess({ items: items.map(toPublicUser) });
  }

  async create(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = createUserSchema.parse(rawBody);
    const item = await this.userService.create(input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toPublicUser(item) }, { status: 201 });
  }

  async update(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID do usuário');
    const rawBody = await parseJsonBody(request);
    const input = updateUserSchema.parse(rawBody);
    const item = await this.userService.update(id, input, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toPublicUser(item) });
  }

  async unlock(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID do usuário');
    const item = await this.userService.unlock(id, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ item: toPublicUser(item) });
  }

  async delete(request: Request, rawId: string): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireRole(auth, ['super_admin']);
    requireCsrf(request, auth, this.allowedOrigin);

    const id = assertUuid(rawId, 'ID do usuário');
    await this.userService.delete(id, {
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess({ ok: true });
  }
}
