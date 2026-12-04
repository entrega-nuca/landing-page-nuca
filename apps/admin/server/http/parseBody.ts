import { z } from 'zod';
import { badRequest } from './errors.js';

const uuidSchema = z.string().uuid();

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest('Corpo da requisição deve ser um JSON válido.');
  }
}

export function assertUuid(value: string, label = 'ID'): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw badRequest(`${label} inválido.`);
  }
  return parsed.data;
}
