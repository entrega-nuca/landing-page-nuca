import { z } from 'zod';

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome completo (mínimo 2 caracteres).')
    .max(120, 'O nome deve ter no máximo 120 caracteres.'),
  email: z
    .string()
    .trim()
    .email('Informe um e-mail válido.')
    .max(255, 'O e-mail deve ter no máximo 255 caracteres.'),
  phone: z
    .string()
    .trim()
    .min(8, 'Informe um telefone válido.')
    .max(20, 'O telefone deve ter no máximo 20 caracteres.'),
  subject: z
    .string()
    .trim()
    .min(3, 'Informe o assunto (mínimo 3 caracteres).')
    .max(150, 'O assunto deve ter no máximo 150 caracteres.'),
  message: z
    .string()
    .trim()
    .min(10, 'Escreva uma mensagem com pelo menos 10 caracteres.')
    .max(3000, 'A mensagem deve ter no máximo 3000 caracteres.'),
  /** Campo honeypot invisível para barrar bots simples. Deve permanecer vazio. */
  website: z
    .string()
    .max(0, 'Envio inválido.')
    .optional()
    .or(z.literal('')),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
