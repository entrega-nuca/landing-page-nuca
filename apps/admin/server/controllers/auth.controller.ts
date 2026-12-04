import { buildClearSessionCookie, buildSessionCookie } from '../http/cookies.js';
import { parseJsonBody } from '../http/parseBody.js';
import { getClientIp, getUserAgent, isSecureRequest } from '../http/requestMeta.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { changePasswordSchema, loginSchema } from '../models/validators.js';
import { SESSION_TTL_SECONDS, type AuthService } from '../services/auth.service.js';
import { jsonSuccess } from '../views/json.view.js';
import { toAuthSessionView } from '../views/user.view.js';

export interface AuthControllerDeps {
  authService: AuthService;
  allowedOrigin: string;
}

export class AuthController {
  private readonly authService: AuthService;
  private readonly allowedOrigin: string;

  constructor(deps: AuthControllerDeps) {
    this.authService = deps.authService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async login(request: Request): Promise<Response> {
    const rawBody = await parseJsonBody(request);
    const input = loginSchema.parse(rawBody);
    const secure = isSecureRequest(request);

    const result = await this.authService.login({
      email: input.email,
      password: input.password,
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    const cookie = buildSessionCookie(result.sessionToken, {
      maxAgeSeconds: SESSION_TTL_SECONDS,
      secure,
    });

    return jsonSuccess(
      toAuthSessionView({
        user: result.user,
        csrfToken: result.csrfToken,
        expiresAt: result.expiresAt,
      }),
      {
        status: 200,
        headers: { 'Set-Cookie': cookie },
      },
    );
  }

  async logout(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    await this.authService.logout({
      sessionId: auth.session.id,
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess(
      { ok: true },
      {
        status: 200,
        headers: { 'Set-Cookie': buildClearSessionCookie({ secure: auth.secure }) },
      },
    );
  }

  async me(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);

    return jsonSuccess(
      toAuthSessionView({
        user: auth.user,
        csrfToken: auth.session.csrfToken,
        expiresAt: auth.session.expiresAt,
      }),
      { status: 200 },
    );
  }

  async changePassword(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    const rawBody = await parseJsonBody(request);
    const input = changePasswordSchema.parse(rawBody);

    const result = await this.authService.changePassword({
      userId: auth.user.id,
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
      ipAddress: auth.ipAddress,
      userAgent: auth.userAgent,
    });

    const cookie = buildSessionCookie(result.sessionToken, {
      maxAgeSeconds: SESSION_TTL_SECONDS,
      secure: auth.secure,
    });

    return jsonSuccess(
      toAuthSessionView({
        user: result.user,
        csrfToken: result.csrfToken,
        expiresAt: result.expiresAt,
      }),
      {
        status: 200,
        headers: { 'Set-Cookie': cookie },
      },
    );
  }
}
