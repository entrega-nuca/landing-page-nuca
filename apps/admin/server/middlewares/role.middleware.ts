import { forbidden } from '../http/errors.js';
import type { AuthMiddlewareResult } from './auth.middleware.js';

export function requireRole(
  auth: AuthMiddlewareResult,
  allowedRoles: readonly ('super_admin' | 'editor')[],
): void {
  if (!allowedRoles.includes(auth.user.role)) {
    throw forbidden('Você não tem permissão para executar esta ação.');
  }
}
