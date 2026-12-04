import { forbidden } from '../http/errors.js';
import { timingSafeEqualStrings } from '../services/auth.service.js';
import type { AuthMiddlewareResult } from './auth.middleware.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function extractRequestOrigin(request: Request): string | null {
  const origin = request.headers.get('origin')?.trim();
  if (origin) {
    try {
      return new URL(origin).origin;
    } catch {
      return null;
    }
  }

  const referer = request.headers.get('referer')?.trim();
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }

  return null;
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

export function requireCsrf(
  request: Request,
  auth: AuthMiddlewareResult,
  allowedOrigin: string,
): void {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const requestOrigin = extractRequestOrigin(request);
  const expectedOrigin = new URL(allowedOrigin).origin;

  const originAllowed =
    requestOrigin !== null &&
    (requestOrigin === expectedOrigin ||
      (!auth.secure && isLocalhostOrigin(expectedOrigin) && isLocalhostOrigin(requestOrigin)));

  if (!originAllowed) {
    throw forbidden('Origem da requisição não autorizada.', 'CSRF_ORIGIN_MISMATCH');
  }

  const headerToken = request.headers.get('x-csrf-token')?.trim() ?? '';
  if (!headerToken || !timingSafeEqualStrings(headerToken, auth.session.csrfToken)) {
    throw forbidden('Token CSRF ausente ou inválido.', 'CSRF_TOKEN_INVALID');
  }
}
