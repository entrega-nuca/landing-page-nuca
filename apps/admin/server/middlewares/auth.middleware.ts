import { extractSessionToken } from '../http/cookies.js';
import { unauthorized } from '../http/errors.js';
import { getClientIp, getUserAgent, isSecureRequest } from '../http/requestMeta.js';
import type { AdminSessionRow, AdminUserRow } from '../models/schema.js';
import type { AuthService } from '../services/auth.service.js';

export interface AuthMiddlewareResult {
  user: AdminUserRow;
  session: AdminSessionRow;
  ipAddress: string;
  userAgent: string;
  secure: boolean;
}

export async function requireAuth(
  request: Request,
  authService: AuthService,
): Promise<AuthMiddlewareResult> {
  const secure = isSecureRequest(request);
  const token = extractSessionToken(request, secure);
  if (!token) {
    throw unauthorized('Sessão ausente ou expirada.');
  }

  const context = await authService.authenticate(token);
  if (!context) {
    throw unauthorized('Sessão inválida ou expirada.');
  }

  return {
    user: context.user,
    session: context.session,
    ipAddress: getClientIp(request),
    userAgent: getUserAgent(request),
    secure,
  };
}
