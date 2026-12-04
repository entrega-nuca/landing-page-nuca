import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import type { AuthService } from '../services/auth.service.js';
import type { PublishService } from '../services/publish.service.js';
import { toPublishHistoryView } from '../views/content.view.js';
import { jsonSuccess } from '../views/json.view.js';

export interface PublishControllerDeps {
  authService: AuthService;
  publishService: PublishService;
  allowedOrigin: string;
}

export class PublishController {
  private readonly authService: AuthService;
  private readonly publishService: PublishService;
  private readonly allowedOrigin: string;

  constructor(deps: PublishControllerDeps) {
    this.authService = deps.authService;
    this.publishService = deps.publishService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async status(request: Request): Promise<Response> {
    await requireAuth(request, this.authService);
    const result = await this.publishService.getStatus();

    return jsonSuccess({
      hasPendingChanges: result.hasPendingChanges,
      pendingChangesCount: result.pendingChangesCount,
      lastPublishedAt: result.lastPublishedAt,
      cooldownRemainingSeconds: result.cooldownRemainingSeconds,
      recentHistory: result.recentHistory.map(toPublishHistoryView),
    });
  }

  async trigger(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const { record, changesCount } = await this.publishService.trigger({
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess(
      {
        record: toPublishHistoryView(record),
        changesCount,
      },
      { status: 201 },
    );
  }
}
