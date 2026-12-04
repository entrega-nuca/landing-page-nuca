export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown, code = 'BAD_REQUEST') =>
  new AppError(400, code, message, details);

export const unauthorized = (message = 'Não autenticado.', code = 'UNAUTHORIZED') =>
  new AppError(401, code, message);

export const forbidden = (message = 'Acesso negado.', code = 'FORBIDDEN') =>
  new AppError(403, code, message);

export const notFound = (message = 'Recurso não encontrado.', code = 'NOT_FOUND') =>
  new AppError(404, code, message);

export const methodNotAllowed = (message = 'Método HTTP não permitido.', code = 'METHOD_NOT_ALLOWED') =>
  new AppError(405, code, message);

export const conflict = (message: string, code = 'CONFLICT') =>
  new AppError(409, code, message);

export const payloadTooLarge = (message = 'Arquivo excede o tamanho máximo permitido.', code = 'PAYLOAD_TOO_LARGE') =>
  new AppError(413, code, message);

export const unsupportedMediaType = (message = 'Formato de arquivo não suportado.', code = 'UNSUPPORTED_MEDIA_TYPE') =>
  new AppError(415, code, message);

export const tooManyRequests = (message = 'Muitas tentativas. Tente novamente mais tarde.', details?: unknown) =>
  new AppError(429, 'TOO_MANY_REQUESTS', message, details);
