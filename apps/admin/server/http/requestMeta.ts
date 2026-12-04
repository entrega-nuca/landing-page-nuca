export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp.slice(0, 64);
  }

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);

  return '127.0.0.1';
}

export function getUserAgent(request: Request): string {
  const ua = request.headers.get('user-agent')?.trim();
  return (ua || 'unknown').slice(0, 255);
}

export function isSecureRequest(request: Request): boolean {
  if (request.url.startsWith('https://')) return true;
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') return true;
  return process.env.NODE_ENV === 'production';
}
