import { z } from 'zod';

const safeAssetOrHttpsUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL da imagem é obrigatória.')
  .max(2048, 'URL da imagem excede o limite permitido.')
  .refine(
    (value) => value.startsWith('https://') || value.startsWith('/media/'),
    'A URL da imagem deve começar com https:// ou /media/.',
  );

const optionalHttpsUrlSchema = z
  .union([
    z
      .string()
      .trim()
      .max(2048, 'URL do site excede o limite permitido.')
      .refine((value) => value === '' || value.startsWith('https://'), 'A URL deve começar com https://'),
    z.null(),
  ])
  .optional()
  .transform((value) => (value === '' || value === undefined ? null : value));

const plainTextOnly = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => !/[<>]/.test(value), `${label} deve conter apenas texto simples (sem tags HTML).`);

export const strongPasswordSchema = z
  .string()
  .min(12, 'A senha deve ter no mínimo 12 caracteres.')
  .max(128, 'A senha deve ter no máximo 128 caracteres.')
  .regex(/[A-Z]/, 'A senha deve conter ao menos uma letra maiúscula.')
  .regex(/[a-z]/, 'A senha deve conter ao menos uma letra minúscula.')
  .regex(/[0-9]/, 'A senha deve conter ao menos um número.')
  .regex(/[^A-Za-z0-9]/, 'A senha deve conter ao menos um símbolo.');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(255),
  password: z.string().min(1, 'Senha é obrigatória.').max(128),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto.').max(120),
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(255),
  password: strongPasswordSchema,
  role: z.enum(['super_admin', 'editor']).default('editor'),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    role: z.enum(['super_admin', 'editor']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Senha atual é obrigatória.').max(128),
  newPassword: strongPasswordSchema,
});

export const institutionalUpdateSchema = z.object({
  mission: plainTextOnly('Missão').pipe(z.string().min(10).max(500)),
  vision: plainTextOnly('Visão').pipe(z.string().min(10).max(500)),
  values: z
    .array(plainTextOnly('Valor').pipe(z.string().min(2).max(80)))
    .min(1, 'Informe ao menos 1 valor.')
    .max(8, 'Máximo de 8 valores permitidos.'),
  contactEmail: z.string().trim().toLowerCase().email('E-mail de contato inválido.').max(255),
  citiesCount: z.number().int().min(1).max(1000),
  ejsCount: z.number().int().min(1).max(5000),
  juniorEntrepreneursLabel: plainTextOnly('Empresários Jr').pipe(z.string().min(1).max(30)),
  federatedEjsLabel: plainTextOnly('EJs federadas').pipe(z.string().min(1).max(30)),
  revenueValue: plainTextOnly('Valor de faturamento').pipe(z.string().min(1).max(30)),
  revenueUnit: plainTextOnly('Unidade de faturamento').pipe(z.string().min(1).max(60)),
  revenueShortLabel: plainTextOnly('Rótulo curto de faturamento').pipe(z.string().min(1).max(40)),
  impactYearsLabel: plainTextOnly('Anos de impacto').pipe(z.string().min(1).max(30)),
  impactProjectsLabel: plainTextOnly('Projetos de impacto').pipe(z.string().min(1).max(30)),
});

export const universityCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífen.'),
  shortName: plainTextOnly('Sigla').pipe(z.string().min(2).max(60)),
  fullName: plainTextOnly('Nome completo').pipe(z.string().min(3).max(180)),
  logoUrl: safeAssetOrHttpsUrlSchema,
  logoAlt: plainTextOnly('Texto alternativo do logo').pipe(z.string().min(3).max(180)),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const universityUpdateSchema = universityCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

export const partnerCreateSchema = z.object({
  name: plainTextOnly('Nome do parceiro').pipe(z.string().min(2).max(120)),
  logoUrl: safeAssetOrHttpsUrlSchema,
  logoAlt: plainTextOnly('Texto alternativo do logo').pipe(z.string().min(3).max(180)),
  websiteUrl: optionalHttpsUrlSchema,
  displayOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const partnerUpdateSchema = partnerCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

export const faqCreateSchema = z.object({
  question: plainTextOnly('Pergunta').pipe(z.string().min(5).max(255)),
  answer: plainTextOnly('Resposta').pipe(z.string().min(10).max(2000)),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const faqUpdateSchema = faqCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

export const reorderSchema = z.object({
  ids: z.array(z.string().uuid('ID inválido na lista de ordenação.')).min(1),
});
