export const PROD_SESSION_COOKIE = '__Host-nuca_session';
export const DEV_SESSION_COOKIE = 'nuca_session';

export function getSessionCookieName(secure: boolean): string {
  return secure ? PROD_SESSION_COOKIE : DEV_SESSION_COOKIE;
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};

  const parsed: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;

    const rawName = part.slice(0, eqIdx).trim();
    const rawValue = part.slice(eqIdx + 1).trim();
    if (!rawName) continue;

    try {
      parsed[rawName] = decodeURIComponent(rawValue);
    } catch {
      // Ignora cookies malformados
    }
  }
  return parsed;
}

export function extractSessionToken(request: Request, secure: boolean): string | null {
  const cookies = parseCookies(request.headers.get('cookie'));
  const preferred = cookies[getSessionCookieName(secure)];
  if (preferred) return preferred;

  if (!secure) {
    return cookies[PROD_SESSION_COOKIE] ?? null;
  }
  return null;
}

export function buildSessionCookie(
  token: string,
  options: { maxAgeSeconds: number; secure: boolean },
): string {
  const name = getSessionCookieName(options.secure);
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`,
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(options: { secure: boolean }): string {
  const name = getSessionCookieName(options.secure);
  const parts = [
    `${name}=`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0',
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
